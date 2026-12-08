import { lookup, resolveMx } from "node:dns/promises";
import net from "node:net";
import tls from "node:tls";

export class MailError extends Error {
  readonly reason: "unreachable" | "refused";

  constructor(reason: "unreachable" | "refused", message: string) {
    super(message);
    this.reason = reason;
  }
}

type Reply = { code: number; text: string };

class Session {
  private buf = "";
  private pending: {
    resolve: (reply: Reply) => void;
    reject: (error: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  } | null = null;

  constructor(private socket: net.Socket) {
    socket.on("data", (chunk: Buffer) => {
      this.buf += chunk.toString("utf8");
      this.pump();
    });
    socket.on("error", (err) => {
      this.fail(new MailError("unreachable", err.message));
    });
    socket.on("close", () => {
      this.fail(new MailError("unreachable", "closed"));
    });
  }

  private fail(error: Error) {
    if (!this.pending) return;
    clearTimeout(this.pending.timer);
    const reject = this.pending.reject;
    this.pending = null;
    reject(error);
  }

  private pump() {
    if (!this.pending) return;
    const lines = this.buf.split(/\r?\n/);
    for (let i = 0; i < lines.length - 1; i++) {
      if (!/^\d{3} /.test(lines[i])) continue;
      const text = lines.slice(0, i + 1).join("\n");
      this.buf = lines.slice(i + 1).join("\n");
      const code = Number(lines[i].slice(0, 3));
      clearTimeout(this.pending.timer);
      const resolve = this.pending.resolve;
      this.pending = null;
      resolve({ code, text });
      return;
    }
  }

  read(ms = 10000): Promise<Reply> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending = null;
        reject(new MailError("unreachable", "timeout"));
      }, ms);
      this.pending = { resolve, reject, timer };
      this.pump();
    });
  }

  write(line: string) {
    this.socket.write(`${line}\r\n`);
  }

  unhook() {
    this.socket.removeAllListeners("data");
    this.socket.removeAllListeners("error");
    this.socket.removeAllListeners("close");
  }
}

function expectCodes(session: Session, codes: number[]): Promise<Reply> {
  return session.read().then((reply) => {
    if (codes.includes(reply.code)) return reply;
    throw new MailError(
      reply.code >= 400 ? "refused" : "unreachable",
      reply.text.slice(0, 180),
    );
  });
}

function header(value: string): string {
  const clean = value.replace(/[\r\n]+/g, " ").trim();
  if (/^[\x20-\x7E]*$/.test(clean)) return clean;
  return `=?UTF-8?B?${Buffer.from(clean, "utf8").toString("base64")}?=`;
}

function dotStuff(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((line) => (line.startsWith(".") ? `.${line}` : line))
    .join("\r\n");
}

function photoPart(
  photo: string | undefined,
): { mime: string; name: string; b64: string } | null {
  if (!photo) return null;
  const match = photo.match(
    /^data:image\/(jpeg|jpg|png|webp);base64,([a-z0-9+/=\r\n]+)$/i,
  );
  if (!match || photo.length > 200_000) return null;
  const kind = match[1].toLowerCase() === "jpg" ? "jpeg" : match[1].toLowerCase();
  const ext = kind === "jpeg" ? "jpg" : kind;
  const b64 = match[2].replace(/\s/g, "");
  if (!b64) return null;
  return { mime: `image/${kind}`, name: `photo.${ext}`, b64 };
}

function message(input: {
  fromName: string;
  to: string;
  subject: string;
  body: string;
  photo?: string;
}): string {
  const name = input.fromName.replace(/[\r\n"]/g, "").trim() || "Applicant";
  const photo = photoPart(input.photo);
  const headers = [
    `Date: ${new Date().toUTCString()}`,
    `From: ${header(name)} <letter@localhost>`,
    `To: ${header(input.to)}`,
    `Subject: ${header(input.subject)}`,
    "MIME-Version: 1.0",
  ];
  if (!photo) {
    return `${[
      ...headers,
      "Content-Type: text/plain; charset=utf-8",
      "Content-Transfer-Encoding: 8bit",
      "",
      dotStuff(input.body),
      "",
    ].join("\r\n")}.\r\n`;
  }
  const boundary = `fo_${Date.now().toString(36)}`;
  const wrapped = photo.b64.replace(/.{1,76}/g, "$&\r\n").trim();
  return `${[
    ...headers,
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    dotStuff(input.body),
    "",
    `--${boundary}`,
    `Content-Type: ${photo.mime}; name="${photo.name}"`,
    "Content-Transfer-Encoding: base64",
    `Content-Disposition: attachment; filename="${photo.name}"`,
    "",
    wrapped,
    "",
    `--${boundary}--`,
    "",
  ].join("\r\n")}.\r\n`;
}

function connectMx(host: string): Promise<net.Socket> {
  return lookup(host, { family: 4 }).then(
    (addr) =>
      new Promise((resolve, reject) => {
        const socket = net.connect({ host: addr.address, port: 25, family: 4 });
        const timer = setTimeout(() => {
          socket.destroy();
          reject(new MailError("unreachable", "timeout"));
        }, 8000);
        socket.once("connect", () => {
          clearTimeout(timer);
          resolve(socket);
        });
        socket.once("error", (err) => {
          clearTimeout(timer);
          reject(new MailError("unreachable", err.message));
        });
      }),
  );
}

async function talk(
  mxHost: string,
  input: {
    fromName: string;
    to: string;
    subject: string;
    body: string;
    photo?: string;
  },
): Promise<void> {
  const socket = await connectMx(mxHost);
  let session = new Session(socket);
  let secure: tls.TLSSocket | null = null;
  try {
    await expectCodes(session, [220]);
    session.write("EHLO localhost");
    const ehlo = await expectCodes(session, [250]);
    if (/STARTTLS/i.test(ehlo.text)) {
      session.write("STARTTLS");
      await expectCodes(session, [220]);
      session.unhook();
      secure = tls.connect({ socket, servername: mxHost });
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          secure?.destroy();
          reject(new MailError("unreachable", "timeout"));
        }, 8000);
        secure?.once("secureConnect", () => {
          clearTimeout(timer);
          resolve();
        });
        secure?.once("error", (err) => {
          clearTimeout(timer);
          reject(new MailError("unreachable", err.message));
        });
      });
      session = new Session(secure);
      session.write("EHLO localhost");
      await expectCodes(session, [250]);
    }
    session.write("MAIL FROM:<>");
    await expectCodes(session, [250]);
    session.write(`RCPT TO:<${input.to}>`);
    await expectCodes(session, [250, 251]);
    session.write("DATA");
    await expectCodes(session, [354]);
    const payload = message(input);
    const target = secure ?? socket;
    await new Promise<void>((resolve, reject) => {
      target.write(payload, (err) =>
        err ? reject(new MailError("unreachable", err.message)) : resolve(),
      );
    });
    await expectCodes(session, [250]);
    session.write("QUIT");
  } catch (err) {
    socket.destroy();
    secure?.destroy();
    throw err;
  }
}

export async function sendLetter(input: {
  fromName: string;
  to: string;
  subject: string;
  body: string;
  photo?: string;
}): Promise<void> {
  const domain = input.to.split("@")[1];
  if (!domain) throw new MailError("unreachable", "no host");
  let records: { exchange: string; priority: number }[];
  try {
    records = await resolveMx(domain);
  } catch {
    throw new MailError("unreachable", "no mx");
  }
  const hosts = records
    .map((row) => ({ ...row, exchange: row.exchange.replace(/\.$/, "") }))
    .sort((a, b) => a.priority - b.priority)
    .slice(0, 2);
  if (!hosts.length) throw new MailError("unreachable", "no mx");

  let last: MailError = new MailError("unreachable", "no mx");
  for (const host of hosts) {
    try {
      await talk(host.exchange, input);
      return;
    } catch (err) {
      last = err instanceof MailError ? err : new MailError("unreachable", "closed");
    }
  }
  throw last;
}
