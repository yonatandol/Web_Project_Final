# מקום ביער - Server Side Upgrade

This project was upgraded from a static client-side website to a Node.js, Express, and SQLite application.

## Project Structure

```text
project/
├── public/
│   ├── css/
│   ├── js/
│   ├── images/
│   └── old static html files
├── routes/
│   ├── activities.js
│   ├── auth.js
│   ├── communityPosts.js
│   ├── helpers.js
│   ├── main.js
│   └── ratings.js
├── database/
│   ├── db.js
│   └── schema.sql
├── server.js
├── package.json
└── README.md
```

## Install Dependencies

```bash
npm install
```

## Create the Database

The SQLite database is created automatically when the server starts.

The SQL table definitions are in:

```text
database/schema.sql
```

The actual database file will be created here:

```text
database/app.sqlite
```

## Run the Server

```bash
npm start
```

Then open:

```text
http://localhost:3000
```

## Default Admin User

The server creates a default admin user if one does not exist:

```text
Email: admin@atnachta.org
Password: 123456
```

## Main Routes

```text
GET  /
GET  /activities
GET  /my-activities
GET  /register
GET  /login
GET  /community
GET  /admin

POST /register
POST /login
POST /logout

POST /activities/join
POST /activities/leave
POST /waiting-list/join

POST /community-posts/create
POST /community-posts/delete

POST /ratings/create
```

## Database Tables

The database includes:

- `users`
- `activities`
- `activity_registrations`
- `waiting_list`
- `community_posts`
- `activity_ratings`

## Functionality Added

- Register with server-side validation.
- Automatically log in after successful registration.
- Login and logout using server sessions.
- Navbar changes based on login state.
- Logged-in users can join activities.
- Users can leave only their own registrations.
- Full activities send users to a waiting list.
- When a registered user leaves, the first waiting user is promoted.
- Users can view only their own activities in “My Activities”.
- Users can create community posts.
- Users can delete only their own community posts.
- Users can rate only activities they joined.
- Admin users can create activities.
- Regular users cannot create, edit, or delete activities.

## Server-Side Validations

The server validates:

- Required fields.
- Valid email format.
- Minimum password length.
- Valid date fields.
- Birth date and loss date cannot be future dates.
- City must be selected from the dropdown list.
- User cannot register twice to the same activity.
- User cannot cancel an activity they are not registered to.
- User cannot join a full activity through the regular join route.
- User cannot delete posts created by another user.
- User cannot rate an activity they did not join.

## Teacher Comments Fixed

- Registration date fields use `input type="date"`.
- Date validation is handled on the server.
- Residential location is a dropdown list.
- After registration, the user is logged in automatically.
- Logged-in users do not see Register/Login in the navbar.
- Logged-in users see Logout and My Activities.
- Activity functionality is available to regular users, not only admins.

## Assumptions

- SQLite is used as the SQL database because it is simple to run locally for a school project.
- Passwords are hashed with Node.js `crypto` SHA-256 for this local project.
- The server renders the main pages directly with Express routes.
- Old `.html` files were moved into `public`, but server routes are the main application entry points.
