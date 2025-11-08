# Business Cards Frontend

Angular application for managing business cards.

## Features

- 📇 Display and filter business cards
- ➕ Create new cards via form or file upload (CSV/Excel)
- 🗑️ Delete cards
- 📥 Export cards as CSV or XML files

## Setup Instructions

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
ng serve
```

4. Open your browser and navigate to `http://localhost:4200`

## Backend API Requirements

The application expects the following API endpoints:

- `GET /cards` - Get all business cards
- `POST /cards` - Create or import a new business card
- `DELETE /cards/:id` - Delete a business card
- `POST /cards/upload` - Upload CSV/Excel file with multiple cards

### Request/Response Formats

**Create Card (POST /cards):**
```json
{
  "name": "",
  "gender": "",
  "date of birth": "",
  "email": "",
  "phone": "",
  "address": "",
  "image": ""
}
```

**Upload File (POST /cards/upload):**
- Content-Type: `multipart/form-data`
- Form field: `file` (CSV or Excel file)

## File Format for Upload

The CSV or Excel file should contain the following columns:
- Name 
- Gender
- Dateofbirth
- Email
- Phone
- Address
- Image
