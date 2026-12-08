# Online Quiz and Assessment Platform

A beginner-friendly full-stack web application for creating multiple-choice quizzes, taking assessments, submitting answers, and reviewing scores and previous attempts.

This project was developed as a group project for the AI Developer and AI Engineering Programme. It brings together the frontend, REST API, and relational database in one application while keeping the code organised and readable.

> **Project scope:** This version uses basic registration and login with bcrypt password hashing. It intentionally does not implement JWT, protected routes, or role-based access control because those concepts are outside the current learning scope. The login approach is for demonstration and learning only, not production security.

## Contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Application architecture](#application-architecture)
- [Project structure](#project-structure)
- [Requirements](#requirements)
- [Installation and setup](#installation-and-setup)
- [Running the application](#running-the-application)
- [Using the application](#using-the-application)
- [API reference](#api-reference)
- [Database design](#database-design)
- [Frontend and backend integration](#frontend-and-backend-integration)
- [Testing](#testing)
- [Common problems](#common-problems)
- [Git and team collaboration](#git-and-team-collaboration)
- [Security and project limitations](#security-and-project-limitations)
- [Future improvements](#future-improvements)
- [Contributors](#contributors)

## Features

### User account

- Register with a name, email address, and password.
- Validate submitted registration and login data.
- Hash passwords with bcrypt before storing them.
- Verify passwords during login.

### Quiz management

- View available quizzes.
- Search quizzes in the frontend.
- Create a quiz with a title and optional description.
- Add multiple-choice questions and answer options.
- Choose the correct option when creating a question.
- Edit quiz details.
- Delete a quiz.

### Taking quizzes and reviewing results

- Open a quiz and view its questions.
- Select an answer for each question.
- Submit answers to the API.
- Calculate the score on the backend.
- View the result of an attempt.
- Review previous attempts and average performance where displayed by the dashboard.

### Interface

- Responsive layout for desktop and smaller screens.
- Clear navigation between the dashboard, quiz library, quiz creation, and results.
- Loading, success, empty-state, and error feedback.

## Technology stack

| Layer | Technology | Purpose |
|---|---|---|
| Structure | HTML5 | Defines the frontend pages and interface elements |
| Styling | CSS3 | Layout, responsive design, and visual presentation |
| Frontend behaviour | Vanilla JavaScript | Handles forms, navigation, rendering, and API requests |
| API | Python and FastAPI | Provides application endpoints and serves the frontend |
| Database | MySQL | Stores users, quizzes, questions, options, and attempts |
| Database access | SQLAlchemy | Maps Python models to database tables and queries data |
| Validation | Pydantic | Validates API request and response data |
| Password security | bcrypt | Hashes and verifies user passwords |
| API documentation | FastAPI Swagger UI | Interactive endpoint documentation and testing |
| Version control | Git and GitHub | Tracks changes and supports group collaboration |

## Application architecture

The application follows a straightforward request-and-response flow:

```text
User / Browser
      |
      | HTML, CSS, JavaScript
      | JavaScript fetch() requests
      v
FastAPI application
      |
      | Pydantic validates request data
      v
API route modules
      |
      | SQLAlchemy queries and updates
      v
MySQL database
      |
      | Results returned through SQLAlchemy
      v
FastAPI response -> JavaScript -> Updated interface
```

The frontend is served directly by FastAPI. In the integrated setup, the browser and API share the same origin, so the frontend uses relative API paths and does not require a separate frontend server.

## Project structure

```text
quiz_backend/
│
├── backend/
│   ├── __init__.py
│   ├── main.py              # FastAPI application and frontend hosting
│   ├── database.py          # Database connection and SQLAlchemy session
│   ├── models.py            # SQLAlchemy database models
│   ├── schemas.py           # Pydantic request and response schemas
│   ├── security.py          # Password hashing and verification
│   └── routes/
│       ├── __init__.py
│       ├── auth.py          # Registration and login endpoints
│       ├── quizzes.py       # Quiz create, read, update, delete
│       ├── questions.py     # Question and answer-option endpoints
│       └── attempts.py      # Submission, scoring, and result endpoints
│
├── frontend/
│   ├── index.html           # Main application interface
│   ├── styles.css           # Frontend styles and responsive layout
│   └── app.js               # UI behaviour and API communication
│
             
├── requirements.txt           # Python dependencies
├── .env.example               # Example database configuration
├── .gitignore                 # Files excluded from Git
└── README.md                  # Project documentation
```

## Requirements

Install or have access to the following:

- Python 3.10 or a compatible newer version
- MySQL Server
- MySQL Workbench (recommended for running the SQL script)
- pip, included with most Python installations
- A browser such as Chrome, Firefox, or Edge
- Git (recommended for collaboration)

## Installation and setup

Follow these steps from a fresh clone or extracted project folder.

### 1. Create the MySQL database

1. Start your MySQL server.
2. Open MySQL Workbench and connect to your local server.
3. Open the `database.sql` file from this project.
4. Execute the script.

The script creates the `quiz_platform` database and the six tables used by the application. If your database user does not have permission to create databases, create the database manually and run the table statements with the appropriate permissions.

### 2. Open the backend project folder

Open a terminal in the `quiz_backend` directory—the directory containing `requirements.txt` and `database.sql`.

### 3. Create a Python virtual environment

**Windows (Command Prompt or PowerShell):**

```bash
python -m venv venv
venv\Scripts\activate
```

**macOS or Linux:**

```bash
python3 -m venv venv
source venv/bin/activate
```

When activated, the terminal usually displays `(venv)` at the beginning of the prompt.

### 4. Install the dependencies

```bash
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### 5. Configure the database connection

1. Copy `.env.example` and name the copy `.env`.
2. Open `.env` in a text editor.
3. Update the values to match your local MySQL configuration.

Example:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_actual_mysql_password
DB_NAME=quiz_platform
```

Use the database username and password configured on your own computer. Do not share or commit the real `.env` file.

## Running the application

Make sure the MySQL server is running and your virtual environment is active. From the `quiz_backend` directory, execute:

```bash
uvicorn app.main:app --reload
```

The application should start and report that the server is running.

| Resource | Address |
|---|---|
| Frontend application | http://127.0.0.1:8000 |
| API documentation (Swagger UI) | http://127.0.0.1:8000/docs |
| Alternative API documentation | http://127.0.0.1:8000/redoc |

Keep the terminal running while you use the application. Press `Ctrl + C` to stop the server.

**Important:** Use the frontend address above. Do not open `frontend/index.html` directly from File Explorer, because the browser may block or mishandle API requests from a `file://` page.

## Using the application

A typical demonstration flow is:

1. Open the frontend in your browser.
2. Register a new account.
3. Log in with the registered email and password.
4. Open the quiz library and browse the available quizzes.
5. Create a quiz with a title and description.
6. Add multiple-choice questions and their answer options. Select the correct option for each question.
7. Open the quiz as a participant and answer the questions.
8. Submit the quiz.
9. Review the score shown by the application.
10. Open the results or attempt history to review previous submissions.
11. Edit or delete a quiz when needed.

The current application uses a simple user profile stored in the browser to remember the logged-in user during the demonstration. See [Security and project limitations](#security-and-project-limitations) for the limitations of this approach.

## API reference

The API uses JSON for request and response bodies unless otherwise stated. You can inspect the exact request schemas and response examples in Swagger UI at `/docs`.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Create a user account |
| `POST` | `/api/auth/login` | Verify login credentials |

Example registration request:

```json
{
  "full_name": "Alex Student",
  "email": "alex@example.com",
  "password": "a_password_at_least_8_chars"
}
```

Example login request:

```json
{
  "email": "alex@example.com",
  "password": "a_password_at_least_8_chars"
}
```

### Quizzes

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/quizzes/` | Retrieve the available quizzes |
| `POST` | `/api/quizzes/` | Create a quiz |
| `GET` | `/api/quizzes/{quiz_id}` | Retrieve one quiz |
| `PUT` | `/api/quizzes/{quiz_id}` | Update quiz title and description |
| `DELETE` | `/api/quizzes/{quiz_id}` | Delete a quiz |

Example create-quiz request:

```json
{
  "title": "Python Fundamentals",
  "description": "A short assessment on Python basics.",
  "creator_id": 1
}
```

The `creator_id` must refer to an existing user in the database.

### Questions and options

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/quizzes/{quiz_id}/questions` | Add a question and its options to a quiz |
| `GET` | `/api/quizzes/{quiz_id}/questions` | Retrieve questions and options for a quiz |
| `DELETE` | `/api/questions/{question_id}` | Delete a question |

Example add-question request:

```json
{
  "question_text": "Which keyword defines a function in Python?",
  "options": ["func", "def", "function", "method"],
  "correct_option_index": 1
}
```

`correct_option_index` is a zero-based position in the `options` array: `0` means the first option, `1` means the second, and so on. It must point to an option that exists.

The questions endpoint returns the question and option text without exposing which option is correct to the quiz participant.

### Quiz submissions and results

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/quizzes/{quiz_id}/submit` | Submit answers and calculate a score |
| `GET` | `/api/users/{user_id}/attempts` | Retrieve attempts for a user |
| `GET` | `/api/attempts/{attempt_id}` | Retrieve one attempt record |

Example submission request:

```json
{
  "user_id": 1,
  "answers": [
    {
      "question_id": 1,
      "selected_option_id": 2
    },
    {
      "question_id": 2,
      "selected_option_id": 5
    }
  ]
}
```

A `selected_option_id` may be `null` for an unanswered question. The backend checks submitted question and option relationships, calculates the result, and saves the attempt and answer records to MySQL.

### General API behaviour

- Successful resource creation typically returns HTTP `201`.
- Successful retrieval or update returns an appropriate `200` response.
- A request containing invalid data may return `422` from Pydantic validation.
- A resource that cannot be found may return `404`.
- Invalid login details or other rejected requests return an error response with a message.

For the most accurate endpoint behaviour and schemas, use the live Swagger documentation generated by the running application.

## Database design

The application uses six relational tables:

| Table | Purpose |
|---|---|
| `users` | Stores user names, unique email addresses, hashed passwords, and creation timestamps |
| `quizzes` | Stores quiz titles, descriptions, creator references, and timestamps |
| `questions` | Stores question text and the quiz each question belongs to |
| `answer_options` | Stores options for each question and marks the correct option in the database |
| `quiz_attempts` | Stores who attempted a quiz, the score, total question count, and attempt time |
| `student_answers` | Stores the selected option and correctness for each answer in an attempt |

Primary keys identify records. Foreign keys connect quizzes to creators, questions to quizzes, options to questions, attempts to users and quizzes, and student answers to attempts/questions/options. These relationships keep the data connected and support result history.

The correct answer is stored in the database but is not included in the public question response schema. Scoring is performed by the backend.

## Frontend and backend integration

The frontend files are located in `frontend/`:

- `index.html` defines the interface.
- `styles.css` defines the appearance and responsive layout.
- `app.js` handles user actions, form submissions, page rendering, and API calls.

JavaScript uses `fetch()` to send HTTP requests to FastAPI. Since FastAPI serves the frontend at the root path, the frontend can use relative API URLs such as `/api/quizzes/`.

FastAPI also includes CORS settings for common local development origins. For the recommended integrated setup, open the application through `http://127.0.0.1:8000` and no separate frontend server is required.

## Testing

### Test through the interface

Use the demonstration flow in [Using the application](#using-the-application). Confirm that records remain available after refreshing the page, because the application stores its data in MySQL.

### Test through Swagger UI

1. Start the application.
2. Open http://127.0.0.1:8000/docs.
3. Expand an endpoint.
4. Select **Try it out**.
5. Enter the request body or path parameter.
6. Select **Execute** and inspect the response and status code.

Testing endpoints individually is useful when troubleshooting frontend integration.

## Common problems

### The application cannot connect to MySQL

- Confirm that MySQL Server is running.
- Check `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` in `.env`.
- Confirm that the `quiz_platform` database and tables were created.
- Read the error message in the terminal where Uvicorn is running.

### `ModuleNotFoundError` when starting FastAPI

Activate the virtual environment and install the requirements again:

```bash
pip install -r requirements.txt
```

### The frontend displays an API or network error

- Confirm Uvicorn is still running.
- Open the application using `http://127.0.0.1:8000`.
- Do not launch the HTML file directly using `file://`.
- Check the browser developer console and the Uvicorn terminal for errors.

### Registration reports that the email is already in use

The email address must be unique. Try logging in with that account or register using a different email address.

### Quiz creation reports that the creator does not exist

The `creator_id` must be the ID of a user already stored in the `users` table. Register and log in first, then create the quiz through the interface.

### The question or submission request returns a validation error

Check the request format in Swagger UI. For a question, provide at least two options and a valid zero-based `correct_option_index`. For a submission, use valid question IDs and option IDs belonging to the quiz.

## Git and team collaboration

For group development, use a shared GitHub repository and make small, meaningful commits. Coordinate changes to shared files, especially `app/main.py`, `app/schemas.py`, and `frontend/app.js`.

A basic workflow:

```bash
git clone <your-repository-url>
cd <your-project-folder>
git status
git add .
git commit -m "Add quiz frontend and API integration"
git push
```

Before committing, confirm that `.env` is not staged. The `.gitignore` file excludes `.env`, the virtual environment, Python cache folders, and compiled Python files.

## Security and project limitations

This project is designed for learning and demonstration. Important limitations include:

- There is no JWT or server-managed login session.
- There are no protected routes or role-based permissions.
- The frontend stores a basic user profile in browser local storage and sends user IDs with certain requests. A client can alter these values.
- Quiz ownership is not enforced through authenticated server-side authorization.
- The project has not been hardened for public deployment or sensitive user data.

Do not use this implementation for real confidential assessments, production accounts, or sensitive information. A production version would need proper authentication, authorization, secure session/token handling, stronger validation and operational protections, and deployment configuration.

## Future improvements

Possible improvements after the required course features are complete:

- Add authentication and authorization when covered in the programme.
- Add quiz duration and a countdown timer.
- Add pagination and richer search/filtering.
- Add question editing and quiz reordering.
- Add more detailed result analytics.
- Add automated backend tests.
- Improve accessibility and keyboard navigation.
- Deploy the application with production configuration and HTTPS.

## Contributors

Add the names and GitHub usernames of your group members here:

- **Member 1:** Name — GitHub username
- **Member 2:** Name — GitHub username
- **Member 3:** Name — GitHub username
- **Member 4:** Name — GitHub username

## Acknowledgements

Developed as a collaborative learning project to practise frontend development, Python API development, database design, and full-stack integration.
