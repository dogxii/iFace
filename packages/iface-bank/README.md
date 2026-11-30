# iface-bank

Create, validate and pack [iFace](https://face.dogxi.me) question banks (format `iface-bank@1`). No dependencies; uses the same validator as the app.

```bash
npx -y iface-bank init my-bank --name "Go 面试题" --author your-github-name
cd my-bank
npx -y iface-bank validate          # add --json for machine-readable output; exits 1 on errors
npx -y iface-bank stats             # questions, difficulty and modules
npx -y iface-bank pack -o bank.json # single-file package for uploading
```

Publish: push the folder to a public GitHub repository and add the topic `iface-bank`; it shows up in the iFace bank market.

Format spec: <https://github.com/dogxii/iface/blob/main/docs/bank-format.md> · for agents: <https://face.dogxi.me/llms.txt>

Built from `packages/iface-bank/` in the iFace repository with `bun run build:cli` (bundles `src/data/bank` and copies `templates/bank/`).
