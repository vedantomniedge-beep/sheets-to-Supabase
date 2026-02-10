## Project Overview

### What did you build?
I built an automated data synchronization system that connects Google Sheets with a Supabase PostgreSQL database using Supabase Edge Functions. The system reads data from a Google Sheet, processes it, and inserts or updates records in a Supabase table using scheduled cron jobs.

### What use case / real-world problem does it solve?
This project eliminates manual data transfer between spreadsheets and backend databases. It allows teams to continue using Google Sheets for data entry while ensuring application databases remain automatically updated.

### Who is the target user?
The target users are developers, startups, and business teams that manage data in Google Sheets but require automated synchronization with a backend database.

---

## Technical Details

### Google Sheet Integration
The system connects to a Google Sheet using its CSV export link. The sheet data is fetched and parsed before being inserted into Supabase.

### Google Sheets API Operations
- Read sheet data using CSV export
- Validate and transform data before database insertion

### Authentication
Authentication is handled server-side using Supabase environment variables and service role keys.

### Data Flow
Data flows in one direction:
Google Sheet → Supabase Database

### Supabase Features Used
- PostgreSQL Database
- Edge Functions
- Scheduled Cron Jobs
- Environment Variables
- Supabase JavaScript Client

---

## Implementation

### Edge Function Logic
The Edge Function performs the following:
- Fetches CSV data from Google Sheets
- Parses CSV safely using a custom parser
- Validates and processes row data
- Performs upsert operations in the Supabase table
- Logs execution details for monitoring

### Database Schema
A table was created to store lead information including:
- ID
- Name
- Email
- Status
- Creation timestamp
- State

The ID field is used as the conflict key for upsert operations.

### Error Handling
The implementation includes:
- Retry mechanism for fetching sheet data
- Handling invalid or incomplete rows
- Managing null or string "null" values
- Removing CSV formatting issues such as BOM characters
- Logging errors for debugging

---

## Demo

### Workflow
1. A new row is added or updated in Google Sheets
2. A scheduled cron job triggers the Edge Function
3. The Edge Function reads and processes sheet data
4. Supabase database is automatically updated

Screenshots or screen recordings can be attached showing data synchronization between Google Sheets and Supabase.

---

## Learnings

### Challenges Faced
- Cron jobs appeared successful but did not update the database due to incorrect function URLs
- CSV parsing issues caused by quoted fields and formatting inconsistencies
- Handling caching issues while fetching Google Sheet data
- Managing authentication securely using service role keys

### Key Learnings
- Integration of Google Sheets with backend services
- Serverless automation using Supabase Edge Functions
- PostgreSQL upsert operations
- Debugging cron-based HTTP automation workflows
- Writing robust data parsing logic for production use
