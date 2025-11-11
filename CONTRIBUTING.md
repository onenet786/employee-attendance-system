# Contributing to Employee Attendance System

Thank you for your interest in contributing! This document provides guidelines for contributing to the project.

## 🚀 Getting Started

1. **Fork the repository** on GitHub
2. **Clone your fork** locally:
   ```bash
   git clone https://github.com/YOUR_USERNAME/employee-attendance-system.git
   cd employee-attendance-system
   ```
3. **Set up the development environment** following the README instructions
4. **Create a new branch** for your feature:
   ```bash
   git checkout -b feature/your-feature-name
   ```

## 🔧 Development Setup

### Prerequisites
- Node.js 14+
- SQL Server 2016+
- Git

### Local Development
```bash
# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env with your database credentials

# Set up database
npm run test-db
npm run setup-users

# Start development server
npm run dev
```

## 📝 Code Style Guidelines

### JavaScript
- Use ES6+ features where appropriate
- Follow consistent indentation (2 spaces)
- Use meaningful variable and function names
- Add comments for complex logic
- Use async/await for asynchronous operations

### SQL
- Use UPPERCASE for SQL keywords
- Use snake_case for table and column names
- Include proper indexes for performance
- Add comments for complex queries

### Frontend
- Use semantic HTML
- Follow responsive design principles
- Keep JavaScript modular and reusable
- Use CSS custom properties for theming

## 🐛 Bug Reports

When filing an issue, please include:

1. **Clear description** of the issue
2. **Steps to reproduce** the problem
3. **Expected vs actual behavior**
4. **Environment information**:
   - OS version
   - Node.js version
   - SQL Server version
   - Browser (if applicable)
5. **Screenshots** if applicable
6. **Error logs** from console/server

## ✨ Feature Requests

For new features:

1. **Check existing issues** to avoid duplicates
2. **Describe the feature** and its benefits
3. **Provide use cases** and examples
4. **Consider backwards compatibility**
5. **Be open to discussion** about implementation

## 🔄 Pull Request Process

1. **Update documentation** if needed
2. **Add tests** for new functionality
3. **Ensure all tests pass**:
   ```bash
   npm test
   npm run test-db
   ```
4. **Update README.md** with new features
5. **Follow conventional commit messages**:
   ```
   feat: add employee photo upload
   fix: resolve attendance calculation bug
   docs: update API documentation
   ```

### Commit Message Format
```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (no logic changes)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Build process or auxiliary tool changes

## 🧪 Testing

### Running Tests
```bash
# Run all tests
npm test

# Test database connection
npm run test-db

# Manual testing
npm run dev
# Open http://localhost:3000/debug for testing tools
```

### Writing Tests
- Add unit tests for new functions
- Include integration tests for API endpoints
- Test error conditions and edge cases
- Mock external dependencies

## 📚 Documentation

- Update README.md for user-facing changes
- Add inline code comments for complex logic
- Update API documentation for new endpoints
- Include examples in documentation

## 🏗️ Architecture Guidelines

### Backend Structure
- Controllers handle HTTP requests/responses
- Models handle database operations
- Middleware handles cross-cutting concerns
- Routes define API endpoints

### Frontend Structure
- Keep JavaScript modular
- Use classes for reusable components
- Separate authentication logic
- Handle errors gracefully

### Database Guidelines
- Use transactions for data integrity
- Implement proper indexing
- Follow normalization principles
- Include foreign key constraints

## 🔒 Security Considerations

- **Never commit sensitive data** (.env files, passwords)
- **Validate all inputs** on both client and server
- **Use parameterized queries** to prevent SQL injection
- **Implement proper authentication** and authorization
- **Follow OWASP guidelines** for web security

## 📋 Review Process

Pull requests will be reviewed for:

1. **Code quality** and style consistency
2. **Security** vulnerabilities
3. **Performance** implications
4. **Test coverage**
5. **Documentation** completeness
6. **Backwards compatibility**

## 🎯 Priority Areas

We're especially interested in contributions for:

- 🔐 Enhanced security features
- 📱 Mobile responsiveness improvements
- ⚡ Performance optimizations
- 🧪 Test coverage improvements
- 📊 Advanced reporting features
- 🌐 Internationalization (i18n)
- 🐳 Docker containerization
- ☁️ Cloud deployment guides

## 💬 Getting Help

- **GitHub Discussions**: For general questions
- **GitHub Issues**: For bugs and feature requests
- **Code Review**: During pull request process

## 📄 License

By contributing, you agree that your contributions will be licensed under the MIT License.

## 🙏 Recognition

Contributors will be recognized in:
- README.md contributors section
- Release notes for significant contributions
- GitHub contributors page

---

Thank you for contributing to make this project better! 🚀