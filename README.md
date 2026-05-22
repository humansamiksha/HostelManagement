# Smart Hostel Management System

A full-stack Smart Hostel Management System built with Express.js, MySQL, and Vanilla JavaScript with a modern Glassmorphism UI. This project is designed as a DBMS Mini Project, featuring a 3NF normalized database.

## Features

*   **Role-Based Access Control:** Distinct dashboards for Admin and Students.
*   **Student Management:** Registration and profile management.
*   **Room Allocation:** Dynamic room status tracking (Available/Full) based on capacity. Admin can allocate rooms to students.
*   **Complaint Management:** Students can raise complaints (Plumbing, Electrical, Cleaning) and track status. Admin can resolve them.
*   **Leave Management:** Students can submit leave requests. Admin can approve or reject them.
*   **Modern UI:** A responsive, premium Glassmorphism design.

## Tech Stack

*   **Frontend:** HTML, CSS (Glassmorphism design), Vanilla JavaScript
*   **Backend:** Node.js, Express.js
*   **Database:** MySQL (3NF Normalized Schema)

## System Architecture

```mermaid
flowchart TD
    subgraph Frontend ["Frontend (Client)"]
        UI[Glassmorphism UI]
        JS[Vanilla JS Logic]
        UI <--> JS
    end

    subgraph Backend ["Backend (Express.js)"]
        API[API Endpoints]
        Auth[Authentication]
        Controllers[Business Logic Controllers]
        API --> Auth
        API --> Controllers
    end

    subgraph Database ["Database (MySQL)"]
        DB[("Hostel Management DB")]
        Users[Users Table]
        Students[Students Table]
        Rooms[Rooms Table]
        Allocations[Allocations Table]
        Complaints[Complaints Table]
        Leaves[Leave Requests Table]
        
        DB --> Users
        DB --> Students
        DB --> Rooms
        DB --> Allocations
        DB --> Complaints
        DB --> Leaves
    end

    %% Connections
    JS <-->|HTTP Requests| API
    Controllers <-->|SQL Queries| DB
    
    %% User Flows
    Student([Student User]) -->|Login/Register| UI
    Student -->|Raise Complaint/Leave| UI
    Student -->|View Profile| UI
    
    Admin([Admin User]) -->|Login| UI
    Admin -->|Manage Rooms/Students| UI
    Admin -->|Resolve Complaints| UI
    Admin -->|Approve Leaves| UI
```

## Database Schema (3NF)

The database `hostel_management` consists of the following tables:

1.  **users**: Stores login credentials (`user_id`, `username`, `password`, `role`).
2.  **students**: Stores student details, linked to `users`.
3.  **rooms**: Stores room details (`room_number`, `capacity`, `type`, `status`).
4.  **allocations**: Links students to rooms (1-to-1 active relationship).
5.  **complaints**: Stores student complaints.
6.  **leave_requests**: Stores student leave requests.

## Setup Instructions

### Prerequisites

*   Node.js installed
*   MySQL Server running

### 1. Database Setup

1.  Open your MySQL client (e.g., MySQL Workbench or CLI).
2.  Run the `schema.sql` file to create the database and tables.
    ```sql
    source /path/to/HostelManagement/schema.sql;
    ```
3.  The schema automatically inserts a default admin user:
    *   **Username:** admin
    *   **Password:** admin123

### 2. Application Setup

1.  Clone or download the repository.
2.  Navigate to the project directory:
    ```bash
    cd HostelManagement
    ```
3.  Install dependencies:
    ```bash
    npm install
    ```
4.  Create a `.env` file in the root directory (or use the existing one) and configure your database connection:
    ```env
    PORT=3000
    DB_HOST=localhost
    DB_USER=root
    DB_PASSWORD=your_mysql_password
    DB_NAME=hostel_management
    ```

### 3. Running the Application

Start the server using:

```bash
npm start
```
*Or for development mode with nodemon:*
```bash
npm run dev
```

The application will be accessible at `http://localhost:3000`.

## Default Login Credentials

*   **Admin:**
    *   Username: admin
    *   Password: admin123
*   **Student:**
    *   Register a new student account via the web interface to log in.
