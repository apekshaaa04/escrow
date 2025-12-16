const http = require("http");
const fs = require("fs");
const WebSocket = require("ws");

const server = http.createServer((req, res) => {
  let file = "";

  if (req.url === "/" || req.url === "/login.html") {
    file = "login.html";
  } else if (req.url.startsWith("/dashboard")) {
    file = "dashboard.html";
  } else {
    res.writeHead(404);
    res.end("Not Found");
    return;
  }

  const html = fs.readFileSync(file, "utf-8");
  res.writeHead(200, { "Content-Type": "text/html" });
  res.end(html);
});

const wss = new WebSocket.Server({ server });

const STOCKS = ["GOOG", "TSLA", "AMZN", "META", "NVDA"];
let prices = {};

STOCKS.forEach(stock => {
  prices[stock] = 100 + Math.floor(Math.random() * 200);
});

setInterval(() => {
  STOCKS.forEach(stock => {
    const delta = Math.random() * 10 - 5;
    prices[stock] = Number((prices[stock] + delta).toFixed(2));

    wss.clients.forEach(client => {
      if (
        client.readyState === WebSocket.OPEN &&
        client.subscribed?.includes(stock)
      ) {
        client.send(
          JSON.stringify({
            type: "priceUpdate",
            stock,
            price: prices[stock]
          })
        );
      }
    });
  });
}, 1000);

wss.on("connection", ws => {
  ws.subscribed = [];

  ws.on("message", msg => {
    const data = JSON.parse(msg);

    if (data.type === "login") {
      ws.email = data.email;
    }

    if (data.type === "subscribe") {
      if (!ws.subscribed.includes(data.stock)) {
        ws.subscribed.push(data.stock);
      }

      ws.send(
        JSON.stringify({
          type: "priceUpdate",
          stock: data.stock,
          price: prices[data.stock]
        })
      );
    }
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
