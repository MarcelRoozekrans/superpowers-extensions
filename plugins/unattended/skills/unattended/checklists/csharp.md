# C# checklist

For the subagent that writes the questions. Each line names something that goes wrong in C# without a compiler error. Write a question only where the change has it.

- **Disposal:** who disposes each stream, connection, timer, semaphore, token source and registration that this code creates, also after an exception or an early return? Does anything still use it then? What the container injects is not this code's to dispose.
- **Reuse:** is a client, sender or connection that is meant to be shared made again for every call?
- **Cancellation:** does every awaited call that takes a token get one, and the right one? Is `OperationCanceledException` caught as if it were an ordinary failure? What is half done when it is thrown?
- **Async:** is there an `async void`, a task that nobody awaits, or a `.Result` or `.Wait()`? Who sees the exception?
- **Shared state:** which fields, statics and collections can two calls touch at once? Can something change between the check and the use, or across an `await`?
- **Null:** where can a value be null although its type says it cannot: a `!`, an `as`, a failed `Try` call, deserialized JSON, a configuration value, a lookup?
- **Options and configuration:** what does a missing key give, such as `false` from `GetValue<bool>`? Is that default safe in production? Which source wins: environment variable, `appsettings.json` or code? Is validation run at startup or only at first use?
- **Dependency injection:** does a singleton hold something scoped? Is a service registered in each branch that needs it, and in the right order of middleware?
- **LINQ:** is a query run twice, run after its context is gone, or run once per element? Can `First`, `Single` or an indexer find nothing?
- **Equality and time:** do `Equals` and `GetHashCode` agree? Are strings compared with the right culture and case? Are local time, UTC and an unspecified kind mixed?
- **Serialization:** do names, enums, casing and null handling match the other side? What happens with an unknown field or value?
- **Trimming and Native AOT**, when the project uses them: does the change need reflection, dynamic code or a serializer without a source-generated context?
- **Exceptions:** is one swallowed, or reported as success? Does `throw ex` lose the stack?
