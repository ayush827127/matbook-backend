import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// In-memory storage
let submissions = [];

// Form Schema
const formSchema = {
  title: "Employee Onboarding",
  description: "Please fill out this form to complete your employee onboarding process.",
  fields: [
    {
      id: "fullName",
      type: "text",
      label: "Full Name",
      placeholder: "Enter your full name",
      required: true,
      validation: {
        minLength: 2,
        maxLength: 100
      }
    },
    {
      id: "email",
      type: "text",
      label: "Email Address",
      placeholder: "your.email@company.com",
      required: true,
      validation: {
        regex: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"
      }
    },
    {
      id: "age",
      type: "number",
      label: "Age",
      placeholder: "Enter your age",
      required: true,
      validation: {
        min: 18,
        max: 100
      }
    },
    {
      id: "department",
      type: "select",
      label: "Department",
      placeholder: "Select your department",
      required: true,
      options: [
        { value: "engineering", label: "Engineering" },
        { value: "marketing", label: "Marketing" },
        { value: "sales", label: "Sales" },
        { value: "hr", label: "Human Resources" },
        { value: "finance", label: "Finance" }
      ]
    },
    {
      id: "skills",
      type: "multi-select",
      label: "Skills",
      placeholder: "Select your skills",
      required: true,
      options: [
        { value: "javascript", label: "JavaScript" },
        { value: "python", label: "Python" },
        { value: "java", label: "Java" },
        { value: "react", label: "React" },
        { value: "nodejs", label: "Node.js" },
        { value: "sql", label: "SQL" }
      ],
      validation: {
        minSelected: 1,
        maxSelected: 4
      }
    },
    {
      id: "startDate",
      type: "date",
      label: "Start Date",
      placeholder: "Select your start date",
      required: true,
      validation: {
        minDate: new Date().toISOString().split('T')[0]
      }
    },
    {
      id: "bio",
      type: "textarea",
      label: "Bio",
      placeholder: "Tell us about yourself",
      required: false,
      validation: {
        maxLength: 500
      }
    },
    {
      id: "agreement",
      type: "switch",
      label: "I agree to the terms and conditions",
      required: true
    }
  ]
};

// Validation function
function validateSubmission(data, schema) {
  const errors = {};

  schema.fields.forEach(field => {
    const value = data[field.id];

    // Required validation
    if (field.required) {
      if (value === undefined || value === null || value === '' || 
          (Array.isArray(value) && value.length === 0)) {
        errors[field.id] = `${field.label} is required`;
        return;
      }
    }

    // Skip further validation if value is empty and not required
    if (!value && !field.required) return;

    // Type-specific validation
    if (field.validation) {
      const val = field.validation;

      // String length validation
      if (val.minLength && value.length < val.minLength) {
        errors[field.id] = `${field.label} must be at least ${val.minLength} characters`;
      }
      if (val.maxLength && value.length > val.maxLength) {
        errors[field.id] = `${field.label} must be at most ${val.maxLength} characters`;
      }

      // Regex validation
      if (val.regex && !new RegExp(val.regex).test(value)) {
        errors[field.id] = `${field.label} format is invalid`;
      }

      // Number validation
      if (val.min !== undefined && value < val.min) {
        errors[field.id] = `${field.label} must be at least ${val.min}`;
      }
      if (val.max !== undefined && value > val.max) {
        errors[field.id] = `${field.label} must be at most ${val.max}`;
      }

      // Date validation
      if (val.minDate && new Date(value) < new Date(val.minDate)) {
        errors[field.id] = `${field.label} must be on or after ${val.minDate}`;
      }

      // Multi-select validation
      if (val.minSelected && Array.isArray(value) && value.length < val.minSelected) {
        errors[field.id] = `Select at least ${val.minSelected} option(s)`;
      }
      if (val.maxSelected && Array.isArray(value) && value.length > val.maxSelected) {
        errors[field.id] = `Select at most ${val.maxSelected} option(s)`;
      }
    }
  });

  return errors;
}

// API Endpoints

// GET /api/form-schema
app.get('/api/form-schema', (req, res) => {
  res.json(formSchema);
});

// POST /api/submissions
app.post('/api/submissions', (req, res) => {
  const errors = validateSubmission(req.body, formSchema);

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      errors
    });
  }

  const submission = {
    id: uuidv4(),
    createdAt: new Date().toISOString(),
    data: req.body
  };

  submissions.push(submission);

  res.status(201).json({
    success: true,
    id: submission.id,
    createdAt: submission.createdAt
  });
});

// GET /api/submissions
app.get('/api/submissions', (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const sortBy = req.query.sortBy || 'createdAt';
  const sortOrder = req.query.sortOrder || 'desc';

  // Sort submissions
  const sorted = [...submissions].sort((a, b) => {
    if (sortOrder === 'asc') {
      return new Date(a.createdAt) - new Date(b.createdAt);
    } else {
      return new Date(b.createdAt) - new Date(a.createdAt);
    }
  });

  // Paginate
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;
  const paginatedSubmissions = sorted.slice(startIndex, endIndex);

  const totalPages = Math.ceil(submissions.length / limit);

  res.json({
    submissions: paginatedSubmissions,
    pagination: {
      currentPage: page,
      totalPages: totalPages,
      totalCount: submissions.length,
      limit: limit
    }
  });
});

// Optional: DELETE endpoint
app.delete('/api/submissions/:id', (req, res) => {
  const index = submissions.findIndex(s => s.id === req.params.id);
  
  if (index === -1) {
    return res.status(404).json({
      success: false,
      message: 'Submission not found'
    });
  }

  submissions.splice(index, 1);
  
  res.json({
    success: true,
    message: 'Submission deleted'
  });
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});