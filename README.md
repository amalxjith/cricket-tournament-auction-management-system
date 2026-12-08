# Cricket Tournament Auction Management System

A full-stack web application designed to manage cricket tournament player auctions, teams, players, bidding, squad allocation, and live projector displays.

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Auction Rules](#auction-rules)
- [Technology Stack](#technology-stack)
- [Application Architecture](#application-architecture)
- [Project Structure](#project-structure)
- [Installation and Setup](#installation-and-setup)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [Future Improvements](#future-improvements)
- [License](#license)

## Overview

The Cricket Tournament Auction Management System simplifies the process of conducting cricket player auctions.

Administrators can manage players and teams, assign icon players, conduct live auctions, track team budgets, manage squads, and display real-time auction announcements on a projector.

The application provides a centralized platform for managing the complete auction workflow.

## Features

### 1. Dashboard
- Overview of auction activities.
- Total teams and player statistics.
- Auction progress tracking.
- Team purse and squad summaries.
- Quick access to management modules.

### 2. Player Management
- Add, edit, view, and delete players.
- Unique player serial numbers.
- Individual player photo uploads.
- Player role management:
  - Batter
  - Bowler
  - All-rounder
- Batting style selection.
- Bowling style selection.
- Player location and contact information.
- Search and filter players.

### 3. Team Management
- Create, edit, and manage teams.
- Team logo uploads.
- Team contact information.
- Team purse management.
- Team squad management.
- Icon player assignment.
- Squad size tracking.

### 4. Live Auction Management
- Search available players by serial number.
- Select players for auction.
- Manual final bid entry.
- Confirm player sales.
- Select winning teams.
- Automatic team balance validation.
- Minimum balance reservation for remaining squad slots.
- SOLD and UNSOLD announcements.
- Undo last sale.
- Reset auction.
- Auction history tracking.

### 5. Team Squad Management
- View signed players for each team.
- Icon player displayed first.
- Player photos and names.
- Player contact information in admin view.
- Squad size tracking.
- Download team squad as PNG.

### 6. Projector Display
- Dedicated live auction display.
- Player introduction screen.
- SOLD announcement screen.
- UNSOLD announcement screen.
- Auction loading screen.
- Thank You screen.
- All Teams Signed Players display.
- Real-time auction updates.
- Stadium-themed visual presentation.
- Cinematic animations and transitions.

### 7. Auction Configuration
- Configurable team auction purse.
- Maximum squad size configuration.
- Player base price configuration.
- Bidding increment configuration.
- Team balance validation.
- Minimum reserve balance calculation.

### 8. Player Signing Card
- Generate official player signing cards.
- High-resolution PNG export.
- Player and winning team information.
- Final auction points display.
- Downloadable signing announcements.

## Auction Rules

The system follows these auction rules:

| Configuration | Value |
|---|---:|
| Total teams | 8 |
| Total players | 88 |
| Icon players | 8 |
| Auction players | 80 |
| Auction purse per team | 30,000 points |
| Maximum squad size | 11 players |
| Icon players per team | 1 |
| Maximum auction purchases | 10 |
| Base price per player | 1,000 points |

### Bidding Increment Rules

| Current bid | Increment |
|---|---:|
| 1,000–1,999 | +100 points |
| 2,000–2,999 | +200 points |
| 3,000 and above | +500 points |

### Team Balance Rules

- Every team starts with 30,000 points.
- Each team has one pre-assigned Icon Player.
- Icon Players count towards the 11-player squad limit but do not consume the auction purse.
- Teams can purchase a maximum of 10 auction players.
- A minimum of 1,000 points must be reserved for every remaining auction slot.
- Teams cannot exceed their available balance or maximum permitted bid.

## Technology Stack

The project uses a full-stack architecture.

Update this section to reflect the exact dependencies installed in the project.

- **Frontend:** React, TypeScript, Tailwind CSS, Vite
- **Backend:** Node.js, Express.js, TypeScript
- **Database:** MongoDB
- **Real-time Communication:** Socket.IO
- **Image Processing:** Sharp
- **Version Control:** Git and GitHub

## Application Architecture

The application consists of the following major components:

- **Frontend:** Admin dashboard, player and team management, live auction controls, and projector display.
- **Backend:** REST APIs, auction business logic, authentication, validation, and transaction management.
- **Database:** Stores player records, team details, auction transactions, and application settings.
- **Real-time Communication:** Synchronizes auction updates between the admin dashboard and projector display.

## Project Structure

The project follows a client-server architecture.

```text
cricket-tournament-auction-management-system/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── services/
│   │   ├── hooks/
│   │   └── assets/
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── models/
│   │   ├── services/
│   │   ├── middleware/
│   │   └── config/
│   └── package.json
│
├── docs/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

*Note: This is an illustrative structure. Adjust it to match the actual repository.*

## Installation and Setup

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- MongoDB
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/cricket-tournament-auction-management-system.git
```

### 2. Navigate to the Project

```bash
cd cricket-tournament-auction-management-system
```

### 3. Install Dependencies

```bash
npm install
```

If the project uses separate client and server dependencies, install them according to their respective package configurations.

### 4. Configure Environment Variables

Create environment files based on the provided `.env.example`.

Configure the required database connection, server port, authentication secrets, and other application settings.

### 5. Start MongoDB

Make sure your MongoDB service is running before starting the backend.

### 6. Start the Application

Use the development scripts defined in the root and individual package.json files.

```bash
npm run dev
```

*The exact startup commands may vary depending on the project configuration.*

## Environment Variables

Example environment configuration:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/cricket_auction
JWT_SECRET=your_secret_key
CLIENT_URL=http://localhost:5173
```

Never commit actual passwords, authentication secrets, or production credentials to GitHub.

## Future Improvements

Potential future enhancements include:

- Advanced auction analytics.
- Detailed player performance reports.
- Multiple tournament support.
- Exportable auction reports.
- Improved auction statistics and insights.
- Enhanced team and player reporting.

## License

This project is currently under development.

A suitable open-source or proprietary license can be selected before public distribution.
