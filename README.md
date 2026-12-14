# みるもの

映画・ドラマ・アニメのリスト(進捗管理のエンタメから 2026-12-14 に独立)。公開: https://neitianguang209-oss.github.io/mirumono/

- 下のボタン: 視聴中・今週・気になる・見た・作品(探す・足す・急ぎ・今月・まとめ・シリーズ)。URL は #/watching #/week #/want #/watched #/works #/month #/cal
- データは Supabase の entame_*(入口は RPC `entame_api`。進捗管理・Muse と共通。変えていない)
- 朝の通知は進捗管理(../hub)の hub-push が送り、押すとここが開く
- 「配信終了が近い」の判定 `src/entame/logic.js` と読み込み `store.js` は hub にも同じものがある。直すときは両方
- localStorage とキャッシュの接頭辞は `mirumono`
- 確認: preview_start の `mirumono`(ポート5518)で `/.devdata/dev.html`(見本データ。公開しない)
- 公開のたびに `sw.js` の `CACHE_NAME` を上げる
