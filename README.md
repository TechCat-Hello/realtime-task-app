# TaskSync（リアルタイムタスク管理アプリ）

[![tests](https://github.com/TechCat-Hello/realtime-task-app/actions/workflows/test.yml/badge.svg)](https://github.com/TechCat-Hello/realtime-task-app/actions/workflows/test.yml)

このアプリは、チーム向けのリアルタイム同期型タスク管理アプリです。   
複数ユーザーが同時にタスクボードを操作でき、変更が即座に全員の画面に反映されると同時に  
Slackによる通知機能も実装しています。

## 🌐 アプリURL（本番環境）

🔗 **https://task-sync.com**


## 🎯 プロジェクト概要

このアプリケーションは、チームでのタスク管理を効率化するために開発しました。  
Trello を参考にしたカンバン方式の UI でドラッグ＆ドロップ操作が可能ですが、  
権限管理や操作ルールを独自に実装しており、ユーザーごとにできる操作が明確に制御されている点が特徴です。

### 主な特徴

- **リアルタイム同期**: WebSocketを使用し、複数ユーザーの操作を瞬時に反映
- **権限管理**: 管理者と一般ユーザーで異なる操作権限を設定
- **直感的なUI**: Material-UIとドラッグ&ドロップで使いやすいインターフェース
- **JWT認証**: リフレッシュトークンを HttpOnly Cookie で保管するトークン認証
- **Slack連携**: タスクの追加・編集・完了など、主要なイベントをSlackへ自動通知

## 👤 利用可能なユーザー（デモ用）

> **注意**: 本番環境では、ログイン画面からの新規登録を無効化しています。  
> セキュリティとデータ保護のため、以下のデモアカウントをご利用ください。

| 種別         | ユーザー名   | パスワード     |
|--------------|--------------|----------------|
| 管理者       | `admin`  | `demo789!` |
| 一般ユーザー | `user1`  | `password123!` |

💡 **管理者と一般ユーザーの違いを体験できます**
- 管理者: 他ユーザーのタスクを同一カラム内で並び替え可能
- 一般ユーザー: 自分のタスクのみ移動・編集・削除可能

> 💻 **開発者向け**: 登録 API（`POST /api/register/`）自体は有効で、IP あたり 5 回/時のレート制限とパスワード強度の検証をかけています。ログイン画面に登録フォームを戻す場合は、`frontend/src/Login.js` 内のコメントアウトを解除してください。


## 🏗 インフラ構成

![TaskSync AWS構成図](docs/architecture-diagram.svg)

CloudFrontを単一のエントリーポイントとして、静的配信(S3)とAPI/WebSocket通信(ALB → EC2 → RDS)をルーティングしています。環境変数やデプロイ手順など詳細は後述の「デプロイ(AWS)」セクションを参照してください。


## 🛠 技術スタック

### フロントエンド
- **React** (19.x) - UIフレームワーク
- **Material-UI** (7.x) - UIコンポーネントライブラリ
- **@hello-pangea/dnd** - ドラッグ&ドロップ機能
- **Axios** - HTTP通信
- **WebSocket** - リアルタイム通信

### バックエンド
- **Django** (5.x) - Webフレームワーク
- **Django REST Framework** - REST API構築
- **Django Channels** - WebSocket通信
- **PostgreSQL** - データベース
- **JWT** - 認証トークン

### インフラ・デプロイ
- **AWS CloudFront** - CDN・エントリーポイント（フロントエンド配信 + APIルーティング）
- **AWS S3** - フロントエンド静的ファイルホスティング
- **AWS ALB** - ロードバランサー（CloudFront → EC2）
- **AWS EC2** - バックエンドサーバー（Daphne + Docker）
- **AWS RDS** - PostgreSQLデータベース（本番環境）
- **Docker** - ローカル開発・本番環境

## 📋 主な機能

### 1. 認証・認可
- JWTによるトークン認証
- アクセストークンの自動更新（リフレッシュトークンは HttpOnly Cookie で保管）
- **管理者/一般ユーザーの権限管理**
- **パスワードリセット機能**（登録済みメールアドレスに再設定用リンクを送信し、リンク経由で新しいパスワードを設定。リンクには有効期限があり、1度使用すると失効）

### 2. タスク管理
- **タスクの作成・編集・削除**
- ステータス管理（To Do / In Progress / Done）
- **ドラッグ&ドロップによる順序変更・ステータス変更**
- タスク作成者の表示
- ステータス別の**進捗グラフ**表示（プログレスバー形式）
- **Slack通知**連携（タスクの作成・更新・完了・削除時に自動通知）

### 3. リアルタイム同期
- **WebSocketによる即座の変更反映**
- **複数ユーザーの同時操作**に対応

### 4. 権限制御
**管理者**
- 全ユーザーのタスクを閲覧
- 自分のタスクは自由に編集・移動
- 他ユーザーのタスクは同一カラム内でのみ順序変更可能

**一般ユーザー**
- 全ユーザーのタスクを閲覧
- 自分のタスクのみ編集・移動・削除可能

#### 詳細な権限マトリクス

| 操作 | 作成者 | 管理者（他ユーザーのタスク） |
|------|--------|------------------------------|
| 削除 | ✅ | ❌ |
| 編集 | ✅ | ❌ |
| 移動 | ✅ | 制限付き* |
| 閲覧 | ✅ | ✅ |

*管理者は他ユーザーのタスクを同一ステータス内でのみ並び替え可能

## 📸 スクリーンショット

### ログイン画面
JWT認証を使用したログイン画面です。
> ユーザー名とパスワードを入力してログインします。

![ログイン画面](docs/screenshots/login.png)

### タスクボード 
To Do、In Progress、Doneの3つのステータスでタスクを管理できます。
> ドラッグ&ドロップでタスクの移動が可能です。

![タスク一覧](docs/screenshots/dashboard.png)

### Slack通知
タスクの作成・更新・完了時にSlackへ自動通知されます。
> チーム全体でタスクの進捗をリアルタイムに共有できます。

![Slack通知](docs/screenshots/slack-notification.png)

### 権限エラー
タスク作成者以外がタスク名を編集しようとすると、エラーメッセージが表示されます。
> 不正な操作を防ぎ、誤編集を防止するための仕様です。  

![権限エラー](docs/screenshots/permission-error.png)

## 📁 プロジェクト構造

```
.
├── .github/workflows/
│   └── test.yml           # CI (pytest / jest)
├── backend/
│   ├── core/              # Django settings and configuration
│   │   ├── settings.py    # Django configuration (production)
│   │   ├── test_settings.py # Test configuration
│   │   ├── asgi.py        # ASGI configuration for WebSockets
│   │   ├── wsgi.py        # WSGI configuration
│   │   ├── urls.py        # URL routing
│   │   └── views.py       # Core views
│   ├── tasks/             # Task app
│   │   ├── models.py      # Task data model
│   │   ├── views.py       # API endpoints
│   │   ├── serializers.py # DRF serializers
│   │   ├── urls.py        # URL routing
│   │   ├── routing.py     # WebSocket routing
│   │   ├── consumers.py   # WebSocket consumer
│   │   ├── middleware.py  # JWT WebSocket authentication
│   │   ├── permissions.py # Custom permissions
│   │   ├── slack_notifier.py # Slack integration
│   │   ├── admin.py       # Django admin
│   │   ├── apps.py        # App configuration
│   │   ├── management/    # Custom management commands
│   │   │   └── commands/
│   │   │       └── create_demo_users.py # Demo user creation
│   │   └── migrations/    # Database migrations
│   ├── tests/             # Test files
│   │   ├── test_auth.py   # Authentication tests
│   │   ├── test_models.py # Model tests
│   │   └── test_tasks.py  # Task API tests
│   ├── conftest.py        # pytest configuration
│   ├── pytest.ini         # pytest settings
│   ├── manage.py          # Django management
│   ├── Dockerfile         # Docker configuration
│   └── requirements.txt   # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── App.js         # Main React component
│   │   ├── App.test.js    # Login state tests
│   │   ├── Login.js       # Authentication forms
│   │   ├── ResetPassword.js # Password reset form
│   │   ├── TaskList.js    # Task board component
│   │   ├── Footer.js      # Copyright and GitHub link
│   │   ├── api.js         # Axios instance with JWT interceptors
│   │   ├── api.test.js    # Token refresh tests
│   │   └── index.js       # Entry point
│   ├── public/            # Static files
│   ├── package.json       # Node.js dependencies
│   └── .gitignore
├── docs/
│   ├── screenshots/               # README screenshots
│   └── architecture-diagram.svg   # AWS構成図(README掲載用)
├── docker-compose.yml     # Docker Compose configuration
├── .env.example           # Environment variables template (local/Docker)
├── .gitignore             # Git ignore rules
├── render.yaml            # 旧Render構成（AWS移行前の記録として保持）
├── LICENSE                # MIT License
└── README.md              # This file
```

## 🚀 ローカル開発環境のセットアップ

### 方法1: Dockerでのセットアップ（推奨）

Docker Composeを使用すると、環境構築が簡単です。

**前提条件:**
- Docker Desktop がインストール済み

```bash
# リポジトリのクローン
git clone <repository-url>
cd realtime-task-app

# .envファイルの作成（Slack通知を使う場合）
cp .env.example .env
# .envファイルを編集してSLACK_WEBHOOK_URLを設定

# コンテナを起動（初回はイメージのビルドも実行）
docker-compose up --build

# バックグラウンドで起動する場合
docker-compose up -d

# コンテナを停止
docker-compose down
```

**Slack通知の設定（オプション）:**
1. `.env`ファイルを作成: `cp .env.example .env`
2. Slack Webhook URLを取得（後述の「Slack連携設定」を参照）
3. `.env`ファイルに`SLACK_WEBHOOK_URL=<取得したURL>`を追記
4. コンテナを再起動: `docker-compose restart backend`

**アクセス:**
- バックエンド: `http://localhost:8000`
- フロントエンド: 別途 `npm start` で起動（`http://localhost:3000`）

**初回のみ: 管理者ユーザー作成**
```bash
# コンテナ内でコマンドを実行
docker-compose exec backend python manage.py createsuperuser
```

---

### 方法2: 手動セットアップ

**前提条件:**
- Python 3.10以上
- Node.js 18以上
- PostgreSQL

#### バックエンドのセットアップ

```bash
# リポジトリのクローン
git clone <repository-url>
cd backend

# 仮想環境の作成
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 依存関係のインストール
pip install -r requirements.txt

# データベースのマイグレーション
python manage.py migrate

# スーパーユーザーの作成
python manage.py createsuperuser

# サーバーの起動
python manage.py runserver
```

#### フロントエンドのセットアップ

```bash
cd frontend

# 依存関係のインストール
npm install

# 開発サーバーの起動
npm start
```

アプリケーションは `http://localhost:3000` で起動します。

---

### Slack連携設定（オプション）

タスクの変更をSlackに通知する機能を有効にする場合:

1. **Slack Appの作成/設定:**
   - [Slack API](https://api.slack.com/apps)にアクセス
   - 新規アプリを作成、または既存のアプリを選択
   - 「Incoming Webhooks」機能を有効化
   - 「Add New Webhook to Workspace」をクリック
   - 通知先のチャンネルを選択
   - 生成されたWebhook URLをコピー

2. **環境変数の設定:**
   
   **Docker使用時:**
   ```bash
   # .envファイルに追記
   SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
   ```

   **AWS本番環境:**
   - EC2の`.env`ファイルに`SLACK_WEBHOOK_URL=<取得したURL>`を追記
   - `docker-compose restart backend` で反映

3. **セキュリティ注意事項:**
   - ⚠️ Webhook URLは絶対に公開リポジトリにコミットしないこと
   - `.env`ファイルは`.gitignore`に含まれており、Gitにコミットされません
   - 万が一URLが漏洩した場合、Slackが自動的に無効化します
   - 無効化された場合は、上記手順で再度Webhook URLを取得してください


## 🚀 デプロイ（AWS）

本番環境はAWSで構築しています。構成図は上部の「🏗 インフラ構成」セクションをご覧ください。

> 📜 **移行の経緯**: 当初はRender + Supabaseで構築していましたが、インフラ構築スキルの習得を目的にAWS（EC2 + RDS + ALB + CloudFront + S3）へ移行しました。当時の構成は`render.yaml`にそのまま残しています。

### 環境変数（EC2の`.env`）

```
SECRET_KEY=<ランダムな文字列>
DEBUG=False
DATABASE_URL=postgresql://postgres:<password>@<rds-endpoint>:5432/tasksync
ALLOWED_HOSTS=<ALBのドメイン>,<EC2のIP>,<CloudFrontのドメイン>
CORS_ALLOWED_ORIGINS=https://task-sync.com
SLACK_WEBHOOK_URL=<SlackのWebhook URL（任意）>
FRONTEND_URL=https://task-sync.com
EMAIL_HOST=<SESのSMTPエンドポイント（任意、パスワードリセット用）>
EMAIL_HOST_USER=<SESのSMTPユーザー名>
EMAIL_HOST_PASSWORD=<SESのSMTPパスワード>
DEFAULT_FROM_EMAIL=no-reply@task-sync.com
```

### デプロイ手順

#### バックエンド（EC2）

```bash
# EC2にSSH接続
ssh -i <your-key.pem> ubuntu@<EC2のIP>   # AMI は Ubuntu 24.04 LTS

# リポジトリのクローン（初回のみ）
git clone <repository-url>
cd realtime-task-app

# .envファイルを作成
cp .env.example .env
# .envを編集して環境変数を設定

# コンテナを起動
docker-compose up -d --build

# マイグレーション・デモユーザー作成（初回のみ）
docker-compose exec backend python manage.py migrate
docker-compose exec backend python manage.py create_demo_users
```

#### 更新デプロイ

```bash
git pull origin main
docker-compose up -d --build
```

#### フロントエンド（S3 + CloudFront）

```bash
cd frontend
npm install
npm run build

# S3バケットにアップロード
aws s3 sync build/ s3://<your-bucket-name> --delete

# CloudFrontキャッシュを削除
aws cloudfront create-invalidation --distribution-id <distribution-id> --paths "/*"
```

## 📊 データベース設計

### Taskモデル
```
- id: 主キー
- title: タスク名
- description: タスク説明（任意）
- status: ステータス（todo/in_progress/done）
- order: 表示順序
- user: 作成者（外部キー）
- created_at: 作成日時
- updated_at: 更新日時
```

## 🔐 API エンドポイント

### 認証
- `POST /api/token/` - ログイン（トークン取得）
- `POST /api/token/refresh/` - トークン更新（Cookie のリフレッシュトークンを使用）
- `POST /api/token/logout/` - ログアウト（Cookie を削除）
- `POST /api/register/` - 新規登録（本番環境では無効化中）
- `GET /api/me/` - ログイン中ユーザー情報の取得
- `POST /api/forgot-password/` - パスワードリセット申請（登録済みメールアドレスに再設定用リンクを送信）
- `POST /api/reset-password/` - パスワードリセット実行（メール内のリンクに含まれるuid・tokenを検証）

### タスク操作
- `GET /api/tasks/` - タスク一覧取得
- `POST /api/tasks/` - タスク作成
- `PUT /api/tasks/{id}/` - タスク更新
- `DELETE /api/tasks/{id}/` - タスク削除
- `POST /api/tasks/reorder/` - タスク並び替え

### その他
- `GET /api/health/` - ALBヘルスチェック用エンドポイント（認証不要）

### WebSocket
- `wss://task-sync.com/ws/tasks/` - リアルタイム通信（本番）
- `ws://localhost:8000/ws/tasks/` - リアルタイム通信（ローカル）

## 💡 技術的な工夫点

### 1. トークン自動更新
アクセストークンの有効期限切れを検知し、リフレッシュトークンで自動的に更新。  
ユーザー体験を損なわない設計。  
リフレッシュトークンは JavaScript から読めない HttpOnly Cookie に、アクセストークンはメモリ上だけに保持し、XSS によるトークンの持ち出しのリスクを抑えています。

### 2. 楽観的UI更新
サーバーレスポンスを待たずに即座にUI更新し、エラー時のみロールバック。  
レスポンシブな操作感を実現。

### 3. WebSocketによるリアルタイム同期
Django Channelsを使用し、効率的な双方向通信を実装。  
タスクの変更を全ユーザーに即座に通知。

### 4. 細かい権限制御
管理者でも他ユーザーのタスクのステータス変更は不可とし、適切な権限分離を実現。

## 📱 使用方法

1. **ログイン**: 管理者または一般ユーザーでログイン
2. **タスク作成**: 上部の入力フォームから新規タスクを作成
3. **タスク移動**: ドラッグ&ドロップでステータスや順序を変更
4. **タスク編集**: タスク名をクリックして編集（自分のタスクのみ）
5. **タスク削除**: 削除ボタンで削除（自分のタスクのみ）

## 🎓 学んだこと・成長したこと

- WebSocketを使ったリアルタイム通信の実装
- JWTを使った認証・認可の仕組み
- React hooksを使った状態管理
- Django REST Frameworkでの細かい権限制御
- 複数ユーザーの同時操作に対応した設計

## 🔄 今後の改善案

### 機能

- [ ] タスク詳細表示機能（説明、作成日時、更新日時の表示）
- [ ] フィルター・検索機能
- [ ] ダークモード対応

### 技術的課題

現時点で把握している制約と、その対応方針です。いずれも優先度を判断したうえで保留しています。

| 項目 | 現状 | 対応方針 |
|---|---|---|
| ビルドツール | Create React App（公式サポート終了済み） | Vite への移行を検討。依存パッケージの警告は開発時のみ使用されるもので、ビルド成果物に含まれないことを確認済み |
| インフラ管理 | AWS 上に手動で構築 | Terraform でコード化する |
| WebSocket のスケール | `InMemoryChannelLayer` を使用（単一インスタンス前提） | 複数台構成にする場合は ElastiCache (Redis) が必要。コストに見合わないため現構成では見送り |
| トークンの失効 | ログアウト時に Cookie を削除するが、発行済みのトークンは有効期限まで有効 | リフレッシュトークンは Simple JWT のブラックリスト機能で失効させる。アクセストークンは有効期限（60分）の短縮で対応する |
| 認証方式 | JWT | ブラウザのみで利用し、画面と API が同じドメインにあるため、新たに設計する場合は Django 標準のセッション認証を採用する。現構成ではトークンの保管方法を改善し、JWT を継続 |

## 📝 License

This project is licensed under the MIT License.  
See the [MIT License](./LICENSE) file for details.

## 📮 Author
TechCat  
GitHub: https://github.com/TechCat-Hello

---

