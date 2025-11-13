# React Portfolio Application

This project is a fully self-contained, single‑file React portfolio application built with modern UI principles, TailwindCSS styling, and dynamic data rendering via GitHub Gists. It is optimized for responsiveness, accessibility, and ease of deployment.

---

## 🚀 Overview

This application serves as a complete personal portfolio website. It dynamically fetches structured profile data (such as bio, projects, experience, skills, etc.) from a public GitHub Gist. The interface renders the content into a clean, modern, responsive layout without requiring any backend.

The entire UI is built using reusable React components and TailwindCSS for styling, while remaining dependency‑light by embedding SVG icons and avoiding third‑party animation/icon libraries.

---

## ✨ Features

### **1. Dynamic Profile Loading via GitHub Gist**

* Fetches JSON data from a specified Gist ID.
* Automatically parses and renders the user's data.
* Supports fallback attempts if multiple files exist in the gist.

### **2. Modern UI & Fully Responsive Layout**

* Clean and elegant design using TailwindCSS utility classes.
* Responsive grid layout for desktop, tablet, and mobile.
* Subtle animations and hover transitions.

### **3. Theme Toggle (Light / Dark Mode)**

* Switch between themes with a single button.
* Remembers the UI state using React state.
* Applies theme at the root level (`<html>`).

### **4. Interactive Components**

* Project search & filtering by tech stack.
* Sliding Contact Modal.
* Skills, Experience, Education, Quick Links, Coding Profiles, and more.

### **5. Zero External Dependencies for Icons**

* All icons included as inline SVG components.
* Avoids build failures due to CDN or icon library imports.

---

## 🧩 Component Breakdown

### **Header**

Displays name, title, theme toggler, and profile links.

### **Hero Section**

Highlights title, summary, focus areas, and basic contact shortcuts.

### **About Section**

Shows a detailed summary and current focus tags.

### **Experience & Education**

Well‑structured lists showing roles, achievements, degrees, and timeline.

### **Projects Panel**

Includes:

* Search bar
* Technology filter dropdown
* Dynamic cards with GitHub/Live links

### **Skills Card**

Displays categorized skills with optional proficiency levels.

### **Coding Profiles**

Shows stats or links from competitive coding platforms.

### **Contact Modal**

Modal overlay with full contact details.

### **Footer**

Displays rotating quotes or fallback message.

---

## 🛠️ Technologies Used

* **React (Hooks + Functional Components)**
* **TailwindCSS**
* **GitHub Gist API**
* **Inline SVG Icons**
* No external icon or animation libraries


You can simply drop the file into your `src/` directory and import it.

---

## 🔧 Setup & Usage

### **1. Install dependencies**
```bash
npm install
npm run dev
```

### **2. Add the Component**

Place the file into `src/PortfolioApp.jsx` and import it in your main application:

```jsx
import PortfolioApp from './PortfolioApp';

function App() {
  return <PortfolioApp />;
}
```

### **3. Update Gist ID**

At the top of the file:

```js
const GIST_ID = 'your_gist_id_here';
```

Make sure your Gist contains **one public JSON file** with structured profile data.

---

## 📝 Gist JSON Structure Example

Here is a minimal example of what your gist file should contain:

```json
{
  "name": "",
  "title": "",
  "location": "",
  "summary": "",
  "contact": {
    "emails": [""],
    "phone": "",
    "github": "",
    "linkedin": "",
    "portfolio": ""
  },
  "experience": [
    {
      "role": "",
      "company": "",
      "location": "",
      "period": "",
      "type": "",
      "responsibilities": [""]
    }
  ],
  "education": [
    {
      "institution": "",
      "degree": "",
      "period": "",
      "gpa": ""
    }
  ],
  "skills": {
    "languages": [""],
    "frameworks": [""],
    "tools": [""],
    "platforms": [""],
    "concepts": [""],
    "soft_skills": [""]
  },
  "current_focus": [""],
  "projects": [
    {
      "title": "",
      "tech_stack": [""],
      "overview": "",
      "highlights": [""],
      "github": "",
      "demo": ""
    }
  ],
  "coding_profiles": {
    "leetcode": {
      "username": "",
      "rating": null,
      "problems_solved": null,
      "rank": ""
    },
    "hackerrank": {
      "username": "",
      "rating": ""
    },
    "codechef": {
      "username": "",
      "rating": null
    }
  },
  "certifications": [""],
  "achievements": [""],
  "quotes": [""]
}

```