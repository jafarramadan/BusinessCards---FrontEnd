# Business Cards Frontend

A modern Angular application for managing business cards with a beautiful UI.

## Features

- 📇 Display business cards in a responsive grid layout
- ➕ Create new cards via form or file upload (CSV/Excel)
- 🗑️ Delete cards
- 📥 Export cards as CSV or XML files
- 🎨 Modern, beautiful design with gradient backgrounds and animations

## Setup Instructions

1. Install dependencies:
```bash
npm install
```

2. Configure the backend API endpoint:
   - Open `src/app/services/business-card.service.ts`
   - Replace `YOUR_BACKEND_API_URL` with your actual backend API URL

3. Start the development server:
```bash
npm start
```

4. Open your browser and navigate to `http://localhost:4200`

## Backend API Requirements

The application expects the following API endpoints:

- `GET /cards` - Get all business cards
- `POST /cards` - Create a new business card
- `DELETE /cards/:id` - Delete a business card
- `POST /cards/upload` - Upload CSV/Excel file with multiple cards

### Request/Response Formats

**Create Card (POST /cards):**
```json
{
  "name": "John Doe",
  "title": "Software Engineer",
  "company": "Tech Corp",
  "email": "john@example.com",
  "phone": "+1 234 567 8900",
  "address": "123 Main St",
  "website": "www.example.com",
  "notes": "Some notes"
}
```

**Upload File (POST /cards/upload):**
- Content-Type: `multipart/form-data`
- Form field: `file` (CSV or Excel file)

## File Format for Upload

The CSV or Excel file should contain the following columns:
- Name (required)
- Title
- Company
- Email
- Phone
- Address
- Website
- Notes

## Project Structure

```
src/
├── app/
│   ├── models/
│   │   └── business-card.model.ts    # Business card interface
│   ├── services/
│   │   └── business-card.service.ts  # API service
│   ├── app.component.ts              # Main component
│   ├── app.component.html            # Main template
│   └── app.component.css             # Component styles
├── styles.css                        # Global styles
└── main.ts                           # Application entry point
```

## Development

This project was built with Angular 17 using standalone components. The application is a single-page application with all functionality in one component for simplicity.