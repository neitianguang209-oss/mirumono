# みるもの

映画・ドラマ・アニメのリストと感想(進捗管理のエンタメから 2026-12-14 に独立)。公開: https://neitianguang209-oss.github.io/mirumono/

- 下のボタン(v3 から): みる(視聴中と今週)・気になる・追加・見た・作品(急ぎ・今月・まとめ・シリーズ)。URL は #/watching #/want #/watched #/works #/month #/cal(#/week は「みる」が開く)
- データは Supabase の entame_*(入口は RPC `entame_api`。進捗管理・Muse と共通)
- 朝の通知は進捗管理(../hub)の hub-push が送り、押すとここが開く
- 「配信終了が近い」の判定 `src/entame/logic.js` と読み込み `store.js` は hub にも同じものがある。直すときは両方
- localStorage とキャッシュの接頭辞は `mirumono`
- 確認: preview_start の `mirumono`(ポート5518)で `/.devdata/dev.html`(見本データ。公開しない)
- 公開のたびに `sw.js` の `CACHE_NAME` を上げる

## v3(2026-12-22) 追加・画像・感想・評判

本人の希望: リストにない作品も足しやすく / 画像を入れやすく / 感想を書きやすく見やすく / 見たあとに「みんなはどう思ったか」を見たい。

- 追加 `add.js`: 名前(Wikipedia の前方一致+検索)・スクショや写真(AI が題名を読む)・コピーしたリンク(題名と代表画像)・うろ覚えの言葉(AI)・そのまま足す。右のボタン1回で「見た/視聴中/気になる」に入る。画像は足したあとに自動で探す
- 画像 `image.js`: ポスターの差し替え(写真・貼り付け・候補・リンク)と、思い出の写真(1作品12枚まで)。縮めた JPEG を表 `entame_images` に置く。ポスターは Edge Function の `?img=<id>` で URL になる(進捗管理でも見える)。写真は合言葉がないと読めない
- 感想 `comment.js`: 4000字まで。書いて1.2秒止まるか、アプリを切りかえると自動で保存
- 見た: ポスターの棚(月ごと)と感想の一覧を切りかえ
- 評判 `review.js`: 「まとめて見る」で Wikipedia の「評価・批評」の節を AI が短くまとめ、表 `entame_reviews` に控える。ネタバレは分けて隠す。自分の感想は AI に送らない。レビューサイトへは検索結果のページへ直接飛ぶ
  - Filmarks・映画.com は規約で内容の複製・保管を禁じているので、読みに行かない(リンクだけ)
  - Gemini の Google 検索つきは有料枠だけ(無料枠は 429)。無料枠のふつうの Gemini を使う。混むと 503 が出るので軽いモデルから順に試す
  - `data.by = 'claude'` は Claude が複数のサイトを読んで入れたもの。アプリからは上書きしない
- 裏側: `supabase/01_mirumono_v3.sql`(表2つと RPC `entame_media`)、`edge/mirumono.ts`(Edge Function `mirumono`。index.ts という名前で公開、verify_jwt は false で合言葉を自分で確かめる)
