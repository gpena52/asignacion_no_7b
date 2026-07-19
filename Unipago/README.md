/# Unipago

Node.js and TypeScript project.

## Requirements

- Node.js 18 or later
- npm (included with Node.js)

## Getting started

```bash
npm install
npm run
```

`npm run` lists the scripts available in this project. Run the appropriate one for development, building, testing, or starting the application, for example:

```bash
npm run dev
npm run build
npm test
```

## Configuration

Create your local configuration from the included template, then fill in the required values:

```bash
cp .env.example .env
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
```

Never commit `.env` files.

## SFTPGo

This project uses [SFTPGo](https://sftpgo.com/) for secure file transfers over SFTP. Configure its connection details through the local `.env` file; do not commit credentials or private keys.
## Project structure

- `src/` Ã¢â‚¬â€ application source code
- `dist/` or `build/` Ã¢â‚¬â€ generated output (ignored by Git)
