# Naming Conventions and Coding Standards

This guide introduces practical naming conventions and coding standards for developers working with JavaScript, React, Node.js, Python, and Java. These are common conventions, not laws: follow the rules already established by your team or project when they differ.

## Why standards matter

Consistent naming and coding practices help developers:

- Understand what code does without tracing every implementation detail.
- Collaborate more easily and review changes faster.
- Reduce avoidable bugs, such as using the wrong variable or function.
- Keep code maintainable as a project and team grow.
- Apply formatting, linting, and testing tools consistently.

Standards are most useful when they make code clearer. Avoid names that are cryptic, misleading, or longer than necessary.

## Naming conventions

A naming convention is a shared pattern for names such as variables, functions, classes, files, and constants.

| Convention | Example | Common use |
| --- | --- | --- |
| `camelCase` | `userName`, `getUserById()` | JavaScript variables/functions; Java variables/methods |
| `PascalCase` | `UserProfile`, `PaymentService` | Classes in Java, Python, and JavaScript; React components |
| `snake_case` | `user_name`, `get_user_by_id()` | Python variables/functions; often Python file names |
| `UPPER_SNAKE_CASE` | `MAX_RETRIES` | Constants in Python and Java; often constants in JavaScript |
| `kebab-case` | `user-profile.css` | Common for CSS class names and web file names |

These are conventions rather than universal language requirements. For example, JavaScript does not require `camelCase`, but it is the standard style for ordinary variables and functions.

### By technology

- **JavaScript:** Use `camelCase` for variables and functions, `PascalCase` for classes, and usually `UPPER_SNAKE_CASE` for true constants that are not reassigned. Use descriptive names such as `accountBalance` rather than `ab`.
- **React:** Name components with `PascalCase`, such as `UserCard`, and name props and event handlers with `camelCase`, such as `userName` and `handleSubmit`. A component file commonly matches its component name, for example `UserCard.jsx`.
- **Node.js:** Node.js uses JavaScript naming conventions. Use `camelCase` for functions and variables, `PascalCase` for classes, and follow the project's existing file naming style. Node.js itself does not impose a separate naming convention.
- **Python:** Follow [PEP 8](https://peps.python.org/pep-0008/): use `snake_case` for variables, functions, and modules; `PascalCase` for classes; and `UPPER_SNAKE_CASE` for constants.
- **Java:** Use `camelCase` for variables and methods, `PascalCase` for classes and interfaces, and `UPPER_SNAKE_CASE` for constants declared with `static final`. Package names are conventionally lowercase.

### Choose names that communicate intent

Prefer names that describe meaning and role:

```js
// Less clear
const x = 12;
function calc(a, b) {
  return a * b;
}

// Clearer
const retryLimit = 12;
function calculateTotal(price, quantity) {
  return price * quantity;
}
```

Short names can be appropriate for very small scopes or well-known conventions (such as `i` for a loop index), but avoid unexplained abbreviations. Use consistent terminology: if a concept is called a `customer` in one part of the application, do not rename it `client` elsewhere without a reason.

## Case-sensitive and case-insensitive languages

A language is **case-sensitive** when uppercase and lowercase letters make identifiers different. In a case-sensitive language, `userName`, `username`, and `UserName` are three different names.

JavaScript, Java, and Python are case-sensitive. This applies to identifiers such as variables, functions, and class names. For example:

```js
const userName = "Asha";
console.log(username); // ReferenceError: `username` was not declared
```

Some languages or contexts are **case-insensitive**, meaning letter case does not distinguish names. SQL identifier behavior depends on the database and configuration; HTML tag names are generally case-insensitive. Do not assume case behavior is the same across languages, tools, or filesystems.

For case-sensitive code, match spelling and capitalization exactly. Also use consistent filename capitalization, especially in projects that may run on both case-sensitive and case-insensitive filesystems.

## Loose typing, dynamic typing, and strict typing

The terms **loose**, **strong**, **weak**, **dynamic**, and **static** typing are often mixed together, but they describe different ideas:

- **Dynamic typing:** A variable's type is associated with its value at runtime. JavaScript and Python are dynamically typed; the same variable can hold values of different types at different times.
- **Static typing:** Types are checked before the program runs, typically during compilation or a type-checking step. Java is statically typed.
- **Type strictness (strong vs. weak):** Describes how readily a language allows operations or conversions between different types. There is no single universally accepted scale for calling a language "strong" or "weak."

JavaScript is often described informally as loosely typed because it performs some implicit conversions. For example, `"5" + 2` produces the string `"52"`. Python is also dynamically typed, but it generally rejects many mixed-type operations rather than silently converting them: `"5" + 2` raises a `TypeError`. Java requires declared types in ordinary code and catches many type mismatches at compile time.

Therefore, **dynamic typing is not the same as weak typing**, and **static typing is not the same as strong typing**. "Strict typing" can mean different things in different contexts. In TypeScript, for instance, enabling `strict` compiler options strengthens static type checking; it does not change JavaScript's runtime into a statically typed language. React and Node.js are environments/frameworks built around JavaScript, so they inherit JavaScript's runtime type behavior.

Regardless of type system, use clear names, validate external input, and avoid relying on surprising implicit conversions.

## Practical coding standards

1. **Be consistent.** Follow the existing project's formatting and naming patterns.
2. **Format automatically.** Use a formatter such as Prettier for JavaScript/React or Black for Python when the project adopts one.
3. **Use linters and checks.** ESLint can catch common JavaScript issues; Java and Python projects also have ecosystem-specific lint and static-analysis tools.
4. **Keep functions focused.** A function should have a clear purpose and a name that describes its action or result.
5. **Avoid unexplained constants.** Give meaningful names to values whose purpose is not obvious.
6. **Handle errors explicitly.** Validate inputs and report failures instead of silently ignoring them.
7. **Write useful comments.** Explain intent or non-obvious decisions; do not restate what clear code already says.
8. **Test behavior.** Add tests for important functionality and edge cases, and run the project's checks before sharing changes.
9. **Keep changes readable.** Prefer straightforward code over clever shortcuts, and avoid unrelated changes in a focused task.

## Quick checklist

- Does each name communicate what the value, function, or type represents?
- Is the correct casing used for this language and kind of identifier?
- Is capitalization consistent everywhere the name is referenced?
- Does the code follow the project's formatter, linter, and existing patterns?
- Are errors and important edge cases handled and tested?
