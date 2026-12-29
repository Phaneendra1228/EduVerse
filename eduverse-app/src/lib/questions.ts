// Dynamic Question Generator Helper
export const generateQuestionsForCourse = (courseTag: string = '', courseTitle: string = '') => {
  const tag = courseTag.toLowerCase();
  const title = courseTitle.toLowerCase();

  if (tag.includes('web') || title.includes('web') || title.includes('react') || title.includes('full-stack')) {
    return [
      { question: "Which HTML tag is used to define an internal style sheet?", options: ["<css>", "<script>", "<style>", "<link>"], correctAnswer: 2 },
      { question: "What does CSS stand for?", options: ["Creative Style Sheets", "Cascading Style Sheets", "Computer Style Sheets", "Colorful Style Sheets"], correctAnswer: 1 },
      { question: "In React, how do you pass data from a parent component to a child component?", options: ["Using state", "Using props", "Using context", "Using Redux"], correctAnswer: 1 },
      { question: "Which of the following is NOT a JavaScript data type?", options: ["String", "Boolean", "Float", "Undefined"], correctAnswer: 2 },
      { question: "What does the 'M' in MERN stack stand for?", options: ["MySQL", "MongoDB", "Mongoose", "MariaDB"], correctAnswer: 1 },
      { question: "Which CSS property is used to control the space outside an element's border?", options: ["padding", "spacing", "margin", "border-spacing"], correctAnswer: 2 },
      { question: "What is the purpose of the useState hook in React?", options: ["To fetch data from APIs", "To handle routing", "To manage state in functional components", "To manipulate the DOM directly"], correctAnswer: 2 },
      { question: "How do you create a function in JavaScript?", options: ["function myFunction()", "function = myFunction()", "create myFunction()", "def myFunction()"], correctAnswer: 0 },
      { question: "Which HTML element is used for the largest heading?", options: ["<heading>", "<h1>", "<head>", "<h6>"], correctAnswer: 1 },
      { question: "What does API stand for?", options: ["Automated Programming Interface", "Application Programming Interface", "Advanced Protocol Integration", "Application Protocol Interface"], correctAnswer: 1 }
    ];
  }

  if (tag.includes('data') || title.includes('python') || title.includes('ai') || title.includes('machine')) {
    return [
      { question: "Which of the following is a core Python library for data manipulation?", options: ["React", "Django", "Pandas", "Flask"], correctAnswer: 2 },
      { question: "What does 'ML' stand for in computer science?", options: ["Maximum Logic", "Machine Learning", "Micro Layouts", "Matrix Loading"], correctAnswer: 1 },
      { question: "Which function is used to output text to the console in Python?", options: ["console.log()", "print()", "echo()", "system.out.println()"], correctAnswer: 1 },
      { question: "What is a tuple in Python?", options: ["A mutable array", "A dictionary of key-value pairs", "An immutable sequence of elements", "A type of loop"], correctAnswer: 2 },
      { question: "Which of the following is used to train a neural network?", options: ["Bootstrap", "Backpropagation", "Binary Search", "Breadth-First Search"], correctAnswer: 1 },
      { question: "What does 'SQL' stand for?", options: ["Structured Query Language", "Standard Query Logic", "System Query Link", "Simple Question Language"], correctAnswer: 0 },
      { question: "Which keyword is used to define a function in Python?", options: ["function", "def", "func", "define"], correctAnswer: 1 },
      { question: "What is the primary purpose of a database index?", options: ["To secure data", "To speed up data retrieval", "To format tables", "To backup data"], correctAnswer: 1 },
      { question: "In machine learning, what is overfitting?", options: ["When a model learns the training data too well, failing to generalize", "When a model is too simple", "When training takes too long", "When a dataset has too many rows"], correctAnswer: 0 },
      { question: "What is a 'DataFrame' in Pandas?", options: ["A 1D array", "A 2-dimensional labeled data structure", "A 3D tensor", "A database connection object"], correctAnswer: 1 }
    ];
  }

  // Generic Questions Fallback
  return [
    { question: "Which of the following represents a boolean value?", options: ["'true'", "1", "true", "0.5"], correctAnswer: 2 },
    { question: "What is the primary purpose of version control systems like Git?", options: ["To compile code automatically", "To track changes in source code during development", "To write better algorithms", "To deploy applications to the cloud"], correctAnswer: 1 },
    { question: "What is a 'bug' in software development?", options: ["An insect inside the computer case", "A feature requested by the client", "An error, flaw, or fault in the code", "A high-performance algorithm"], correctAnswer: 2 },
    { question: "Which protocol is primarily used to transmit web pages?", options: ["FTP", "SMTP", "HTTP", "SSH"], correctAnswer: 2 },
    { question: "What does 'GUI' stand for?", options: ["General User Integration", "Graphical User Interface", "Global Universal Identifier", "Graphical Unit Interface"], correctAnswer: 1 },
    { question: "Which of the following is an example of an operating system?", options: ["Microsoft Word", "Google Chrome", "Linux", "Python"], correctAnswer: 2 },
    { question: "What is an algorithm?", options: ["A physical computer component", "A programming language", "A step-by-step set of instructions to solve a problem", "A type of database"], correctAnswer: 2 },
    { question: "What does 'IDE' stand for?", options: ["Integrated Development Environment", "Internal Design Engine", "Interactive Data Explorer", "Internet Deployment Enterprise"], correctAnswer: 0 },
    { question: "Which symbol is typically used for single-line comments in many C-style languages?", options: ["<!--", "/*", "//", "#"], correctAnswer: 2 },
    { question: "What is a variable in programming?", options: ["A mathematical equation", "A named container for storing data values", "A type of error", "A compiled program file"], correctAnswer: 1 }
  ];
};

