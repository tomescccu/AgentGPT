# Audiobook Converter MVP

A modern web application that converts documents (PDF, DOCX, TXT, EPUB) into high-quality audiobooks using the UnrealSpeech API. Built with Next.js, Supabase, and TypeScript.

## Features

### Core Functionality
- **Document Upload**: Support for PDF, DOCX, TXT, and EPUB files
- **Text-to-Speech Conversion**: High-quality audio generation using UnrealSpeech API
- **Multi-language Support**: Convert documents to audiobooks in 10 different languages
- **In-app Streaming**: Secure audiobook playback with position memory
- **Library Management**: Organized storage with slot-based system

### User Management
- **Authentication**: Secure user registration and login via Supabase Auth
- **Slot System**: 
  - Free plan: 4 audiobook slots
  - Limited deletion (1 per month for free users)
  - Upgrade paths for paid plans (future implementation)

### Audio Player Features
- **Position Memory**: Remembers playback position for each audiobook
- **Standard Controls**: Play/pause, skip forward/backward (15s)
- **Progress Tracking**: Visual progress bar with click-to-seek
- **Volume Control**: Adjustable audio volume
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

- **Frontend**: Next.js 14 with App Router, TypeScript, Tailwind CSS
- **Backend**: Supabase (Database, Authentication, Storage)
- **Text-to-Speech**: UnrealSpeech API
- **File Processing**: 
  - PDF: pdf.js
  - DOCX: mammoth.js
  - TXT: Native browser APIs
  - EPUB: Custom text extraction
- **UI Components**: Custom components with Headless UI and Lucide icons

## Setup Instructions

### Prerequisites
- Node.js 18+ and npm
- Supabase account
- UnrealSpeech API account

### 1. Environment Setup

Create a `.env.local` file in the root directory:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# UnrealSpeech API
UNREALSPEECH_API_KEY=your_unrealspeech_api_key

# App Configuration
NEXTAUTH_SECRET=your_nextauth_secret
NEXTAUTH_URL=http://localhost:3000
```

### 2. Supabase Setup

1. Create a new Supabase project
2. Run the SQL schema from `supabase-schema.sql` in your Supabase SQL editor
3. Enable Row Level Security (RLS) on all tables
4. Create a storage bucket named 'audiobooks'
5. Copy your project URL and keys to `.env.local`

### 3. UnrealSpeech Setup

1. Sign up for UnrealSpeech API at [unrealspeech.com](https://unrealspeech.com)
2. Get your API key from the dashboard
3. Add the API key to `.env.local`

### 4. Install Dependencies

```bash
npm install
```

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## Database Schema

### Tables

#### profiles
- User profile information
- Plan type and slot management
- Delete quota tracking

#### audiobooks
- Audiobook metadata
- Processing status
- Playback position tracking

### Storage
- **audiobooks bucket**: Stores generated MP3 files
- Row Level Security ensures users can only access their own files

## API Endpoints

### POST /api/convert-speech
Converts text to speech using UnrealSpeech API
- Input: `{ text: string, language: string }`
- Output: MP3 audio buffer

## File Processing

The application supports multiple document formats:

- **PDF**: Extracts text using PDF.js
- **DOCX**: Processes Word documents with mammoth.js  
- **TXT**: Direct text file reading
- **EPUB**: Custom text extraction from EPUB structure

## Audio Conversion Process

1. User uploads document
2. Text extraction based on file type
3. Text chunking for API limits
4. UnrealSpeech API conversion
5. Audio file storage in Supabase
6. Database record creation
7. User notification of completion

## Security Features

- Row Level Security (RLS) on all database tables
- Secure file storage with user-specific access
- API key protection on server-side
- Input validation and sanitization

## Future Enhancements

### Planned Features
- **Paid Plans**: 
  - Tier 1: More storage slots
  - Tier 2: Unlimited conversions
  - Tier 3: Unlimited conversions + deletes
- **Advanced Audio Features**:
  - Playback speed control
  - Audio quality selection
  - Chapter/bookmark support
- **Enhanced Processing**:
  - Batch uploads
  - Background processing queue
  - Progress notifications

### Technical Improvements
- Audio file chunking and streaming
- Advanced EPUB processing
- Performance optimizations
- Mobile app development

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Check the documentation
- Open an issue on GitHub
- Contact support team

---

Built with ❤️ using Next.js, Supabase, and UnrealSpeech API