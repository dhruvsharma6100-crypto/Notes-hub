# Notes Hub

Notes Hub is a cloud-based study material sharing platform where students can upload and download study notes.

## Features
- Secure Login & Registration (Firebase Auth)
- Upload PDF, DOC, DOCX files (Amazon S3)
- Manage study notes & store metadata (Firestore)
- Search, filter, and download notes
- Add notes to favorites
- Admin dashboard for managing users and content

## Project Structure
- `frontend/`: Contains all HTML, CSS, Vanilla JS, and assets.
- `backend/`: Node.js/Express REST API.

## Setup
1. Clone the repository.
2. Run `npm install` in the root folder.
3. Copy `.env.example` to `.env` and fill in your Firebase and AWS credentials.
4. Run `npm run dev` to start the backend server.
5. Open `frontend/index.html` in your browser or use a live server extension.
