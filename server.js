const express = require("express");
const webpush = require("web-push");
const fs = require("fs");

// ★ Node22 での正しい読み込み方法
const { HttpsProxyAgent } = require("https-proxy-agent");

// ★ プロキシ設定（筑波技術大学）
const proxy = "http://proxy.a.tsukuba-tech.ac.jp:8080";
const agent = new HttpsProxyAgent(proxy);

const app = express();
app.use(express.static("public"));
app.use(express.json());

// VAPIDキー
const vapidKeys = {
  publicKey: "BPnEu4r3HZpksBsB6KldVfKq6RhkqVUrj-XM6VfSjhcPjb6RCP59I7fPsHCA6-8TC96b11J_vok4SDu_aAWvTHc",
  privateKey: "IMEfHOvLGaQIILQ-cU61WiYs77y6OA1625gXpGtlss0"
};

webpush.setVapidDetails(
  "mailto:test@example.com",
  vapidKeys.publicKey,
  vapidKeys.privateKey
);

// 購読情報
const SUB_FILE = "subscriptions.json";
let subscriptions = [];
if (fs.existsSync(SUB_FILE)) {
  subscriptions = JSON.parse(fs.readFileSync(SUB_FILE, "utf8"));
}

app.post("/subscribe", (req, res) => {
  const sub = req.body;
  console.log("=== 購読情報を受信しました ===");
  console.log(sub);

  if (!subscriptions.some(s => s.endpoint === sub.endpoint)) {
    subscriptions.push(sub);
    fs.writeFileSync(SUB_FILE, JSON.stringify(subscriptions, null, 2));
    console.log("購読を追加:", sub.endpoint);
  }

  res.sendStatus(201);
});

// ★ 通知送信（プロキシ対応）
app.post("/send", async (req, res) => {
  const payload = JSON.stringify({
    title: "通知タイトル",
    body: "WebPush が届きました！"
  });
  
  const options = {
    proxy: "http://proxy.a.tsukuba-tech.ac.jp:8080"
  };

  for (let sub of subscriptions) {
    try {
      await webpush.sendNotification(sub, payload, options);
      console.log("通知送信成功:", sub.endpoint);
    } catch (err) {
      console.error("送信エラー:", err);
    }
  }

  res.send("OK");
});

app.listen(3000, () => { //サーバー起動
  console.log("http://localhost:3000");
  console.log("Public Key:", vapidKeys.publicKey);
});
