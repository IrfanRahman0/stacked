// Stands in for Gmail: takes emails on 3103 and shows them on 3102.
import { createServer } from "node:http";
import { createServer as createMailServer } from "node:net";

let emails = "";
createServer((_, response) => response.end(emails)).listen(3102, "127.0.0.1");
createMailServer((socket) => {
  let reading = false;
  socket.on("error", () => {});
  socket.write("220 ready\r\n");
  socket.on("data", (data) => {
    const text = data.toString();
    if (reading) {
      emails += text;
      if (!emails.endsWith("\r\n.\r\n")) return;
      reading = false;
      socket.write("250 ok\r\n");
    } else if (text.startsWith("DATA")) {
      reading = true;
      socket.write("354 go on\r\n");
    } else if (text.startsWith("QUIT")) socket.end("221 bye\r\n");
    else socket.write("250 ok\r\n");
  });
}).listen(3103, "127.0.0.1");
