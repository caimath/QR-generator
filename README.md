# QR-generator

A QR code generator for links, plain text, Wi-Fi networks, email and contacts.  

QR codes are generated in your browser

## Features

- Live QR code preview
- Custom foreground and background colors
- PNG and SVG downloads
- Copy the QR code to your clipboard

## Run locally

Run these commands in your terminal:

```bash
# Clone the project
git clone https://github.com/caimath/QR-generator.git
cd QR-generator

# Install dependencies 
npm ci
npm run build
npx vite preview
```

Open the URL shown in your terminal (usually `http://localhost:5173`)

Vite writes the production files to `docs/`. The preview server lets you test the same build that GitHub Pages will serve.

## Stack

- The QR code logic lives in [`src/main.jsx`](src/main.jsx)
- Built with GitHub Actions
- Deployed with GitHub Pages

## Deployment

- GitHub Actions builds and deploys the site to GitHub Pages on pushes to the `main` branch. Pushes that only change `README.md` skip the workflow.
The `docs/` directory is generated during the build.

- Dependabot checks for updates to npm dependencies and GitHub Actions and opens pull requests for available updates.
