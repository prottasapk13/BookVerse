# 📚 BookVerse – Online Bookstore Management System

BookVerse is a full-stack online bookstore application developed using the MERN stack as a university semester project. It provides a platform where customers can discover books, manage shopping carts, place orders, and explore their reading interests. Administrators and vendors can manage books and bookstore operations through dedicated dashboards.

## 🌐 Live Demo

- **Frontend:** https://book-verse-seven-wine.vercel.app/
- **Backend:** https://bookverse-backend-hy7j.onrender.com/
- **GitHub:** https://github.com/prottasapk13/BookVerse

## ✨ Features

### 👤 Customer Features
- User registration and login
- Secure authentication using JWT
- Browse and search books
- Filter books by category
- Shopping cart management
- Wishlist management
- Book reviews and ratings
- Apply discount coupons
- Place orders and view order history
- User profile management
- Password recovery

### 👨‍💼 Administrator Features
- Admin dashboard
- Add, edit and delete books
- Manage categories and inventory
- Manage users and orders
- Manage discount coupons
- View bookstore statistics
- Manage vendor applications

### 🏪 Vendor Features
- Vendor dashboard
- Manage book listings
- Track inventory
- View vendor-related order information

### 💳 Payment Features
- Payment gateway integration
- Payment initiation
- Payment callback handling
- Payment success, failure and cancellation handling
- Payment verification implementation (live transaction not yet verified)

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend |
| Vite | Development and build tool |
| Bootstrap 5 | UI framework |
| CSS3 | Styling |
| Node.js | Backend runtime |
| Express.js | REST API |
| MongoDB Atlas | Database |
| Mongoose | Database modeling |
| JWT | Authentication |
| bcryptjs | Password hashing |
| Jest | Backend testing |
| Git & GitHub | Version control |
| Vercel | Frontend deployment |
| Render | Backend deployment |

## 📂 Project Structure

```text
BookVerse/
│
├── public/
├── src/
│   ├── components/
│   ├── context/
│   ├── pages/
│   ├── App.jsx
│   └── main.jsx
│
├── server/
│   ├── config/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── __tests__/
│   ├── app.js
│   ├── server.js
│   └── package.json
│
├── package.json
├── vite.config.js
├── vercel.json
└── README.md
```

## 🔗 API Route Groups

| Route | Purpose |
|---|---|
| `/api/auth` | User authentication |
| `/api/books` | Book management |
| `/api/orders` | Order management |
| `/api/admin` | Admin operations |
| `/api/payment` | Payment processing |
| `/api/reviews` | Book reviews and ratings |
| `/api/wishlist` | Wishlist management |
| `/api/coupons` | Discount coupons |
## 🚀 Installation and Setup

### Prerequisites
- Node.js
- npm
- MongoDB Atlas account
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/prottasapk13/BookVerse.git
cd BookVerse
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Install Backend Dependencies

```bash
cd server
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the `server` directory and configure the required environment variables.

Do not upload secret keys, database credentials or payment credentials to GitHub.

### 5. Start the Backend

From the `server` directory:

```bash
npm start
```

### 6. Start the Frontend

Open another terminal:

```bash
cd F:\bookverse
npm run dev
```

Open the local Vite URL shown in the terminal.

## 🧪 Testing

Backend tests are written using Jest.

Run the tests from the `server` directory:

```bash
npm test -- --runInBand
```

The latest recorded test run passed **67 tests across 7 test suites**.

## 🌐 Deployment

BookVerse uses:

- **Vercel:** Frontend hosting
- **Render:** Backend hosting
- **MongoDB Atlas:** Cloud database

## 🔐 Security

- Password hashing with bcryptjs
- JWT-based authentication
- Protected API routes
- Role-based authorization
- Environment variables for sensitive configuration

## 🎯 Project Objective

The objective of BookVerse is to develop a user-friendly online bookstore that demonstrates full-stack web development concepts, database management, authentication, REST API development, and deployment.

## 📄 License

Developed for academic and educational purposes as a university semester project.
