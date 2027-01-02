# The source of libraries in a review: evaluation

Two questions: do the subagents of `review.md` find more when they can read the libraries that a change relies on, and can a session get that source in any language? It follows on `2027-01-01-second-opinion.md`. All subagents were fresh Sonnet agents.

## Why

One major finding of CodeRabbit in MarcelRoozekrans/Angelia.NET#30 was missed by every reviewer before: the limit on refreshing the sign-in keys does not hold after a failed fetch. CodeRabbit quoted the source of Microsoft.IdentityModel for it, which is not in the repo.

## Results

Each row is one run of the three subagents, one per focus.

| Case | Without library source | With library source |
|---|---|---|
| PR #30, source from the repository | 1 of CodeRabbit's 2 findings, not the major one | 2 of 2, the major one by all three |
| PR #30, decompiled with `ilspycmd` | as above | 2 of 2, the major one by two of three |
| Python, a library that no model knows | 0 of 2 planted defects | 2 of 2, both by all three |
| Python, `aiocache` 0.12.3 | 2 of 2 planted defects, from memory | not run |

- The planted defects: a second caller stops waiting after a default of the library, and an answer of `None` is never kept. Both were first shown by running the code.
- The gain is in libraries the model does not know, and in details of ones it does. Without source, the subagents said that they could not check the unknown library.
- PR #30 cost 138,000 to 190,000 tokens per subagent, against 110,000 to 155,000 in the first test without source.

## Getting the source

A session followed the section for a set of packages in several ecosystems.

| Package | Outcome |
|---|---|
| Microsoft.IdentityModel.Protocols (NuGet, MIT) | Decompiled |
| Syncfusion.Licensing (NuGet, closed licence) | Left out and reported, not decompiled |
| marked (npm, minified) | Source taken from the source map in the package |
| aiocache (PyPI) | Source read from the package folder |
| guava (Maven) | Not tested: the registry refused the download, and the session reported it as not checked |

For PR #30 a session decompiled 17 packages and framework files. The first wording left open what to do without a lock file, whether a source map counts, which framework file to take and how to find a tag. The section now says so. The set without guava was run again with that wording and gave the same outcomes.

## Caveats

- One run per case. In the first row the libraries were chosen by someone who knew that the finding was about a library.
- Fetching a source package or a repository, step 3, was not reached by any session. Java was not tested.
- No session has run a milestone with it.
