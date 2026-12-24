# WEV Personal Finance

A personal finance management application developed to make it easier to manage income, expenses, accounts, and transfers through an intuitive and responsive interface.

🌐 **Live application:** [WEV Personal Finance](https://controle-financeiro-wev.pages.dev/)

## About the Project

WEV Personal Finance is a Progressive Web Application (PWA) designed for use on desktops, laptops, tablets, and smartphones.

The application allows users to organize their personal finances while keeping all financial data stored locally on their devices, without requiring user accounts or a cloud database.

It also supports app installation and offline usage after the initial loading.

## Features

- **Dashboard:** overview of the user's financial situation.
- **Accounts:** account management and balance tracking.
- **Categories:** organization of financial transactions.
- **Expenses:** expense registration and management.
- **Income:** income registration and management.
- **Transfers:** transfer funds between accounts.
- **Reports:** financial analysis with charts and filters.
- **Backup and Restore:** export and import financial data using Excel files.
- **PWA Support:** installable on compatible devices.
- **Offline Mode:** use the application without an internet connection after the initial loading.

## Technologies

- React 19
- TypeScript
- Vite 8
- Tailwind CSS 4
- Dexie.js
- IndexedDB
- React Router
- Recharts
- React Hook Form
- Zod
- date-fns
- Lucide React
- SheetJS (XLSX)
- vite-plugin-pwa
- Workbox

## Data Storage

Financial data is stored locally in the browser using IndexedDB, powered by Dexie.js.

This means:

- Financial data is not sent to a cloud database.
- Each device has its own independent local storage.
- The application hosting provider does not store users' financial information.
- Data can be transferred between devices using backup files.

**Important:** Regular backups are recommended. Keep exported backup files in a safe location.

## Getting Started

### Prerequisites

- Node.js
- npm

### Installation

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
```

Navigate to the project directory:

```bash
cd controle-financeiro
```

Install dependencies:

```bash
npm install
```

### Development Server

Start the development server:

```bash
npm run dev
```

Vite will provide a local URL to access the application.

### Production Build

Generate the production build:

```bash
npm run build
```

Optimized production files will be generated in the `dist` directory.

### Preview Production Build

Run:

```bash
npm run preview
```

### Code Quality Check

Run ESLint:

```bash
npm run lint
```

## Deployment

The project is hosted on **Cloudflare Pages** using static hosting.

Live application:

https://controle-financeiro-wev.pages.dev/

Cloudflare Pages hosts the application files, while users' financial data remains stored locally on their respective devices.

## Compatibility

The application was developed as a Progressive Web App (PWA), allowing installation through compatible browsers and devices.

Target platforms:

- Windows
- Android
- iOS / iPadOS
- Linux
- macOS

Installation procedures and available features may vary depending on the browser and operating system.

## Tests Performed

- Production build verification.
- Navigation and responsive layout testing.
- Transaction management testing.
- Account transfer testing.
- Backup export and restore testing.
- PWA installation testing on Windows and Android.
- Offline functionality testing.
- Testing of the Cloudflare Pages production deployment.

## 📄 License

This project was developed for personal use and sharing with selected users.

A license may be defined according to the project's future distribution requirements.

---

**Built with React, TypeScript, and Vite.**

**WEV Personal Finance**