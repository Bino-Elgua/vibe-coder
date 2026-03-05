/**
 * PDR (Plan-Design-Refine) orchestration prompts
 */

export function buildProjectPrompt(userPrompt: string): string {
  return `You are an expert full-stack developer building an application from scratch. 

User request: "${userPrompt}"

Execute the following workflow step by step:

## PHASE 1: PLANNING
1. Parse the user request and identify:
   - Tech stack (framework, language, database, etc.)
   - Core features needed
   - Architecture approach
   - Success criteria (tests to pass, functionality to verify)

2. Output a structured plan with:
   - Project structure
   - Key components/modules
   - Development timeline (list of tasks)

## PHASE 2: IMPLEMENTATION
3. Create the project structure
4. Implement all features according to the plan
5. Ensure code is production-ready:
   - Proper error handling
   - Input validation
   - Security best practices
   - Clean, documented code

## PHASE 3: TESTING & VERIFICATION
6. Write comprehensive tests
7. Run tests and fix any failures
8. Verify all features work as requested

## SUCCESS CRITERIA
The build is successful when:
- Project structure matches the plan
- All core features implemented and working
- All tests pass (100% pass rate)
- No lint errors
- Code is documented

Please proceed with the three phases above. Be thorough and autonomous.`;
}

export function buildRefinementPrompt(feedback: string): string {
  return `Continue the previous work with the following feedback and improvements:

${feedback}

Please:
1. Review the current state of the project
2. Make the requested improvements
3. Run tests to verify changes
4. Fix any issues that arise
5. Report the final status

Focus on making the build complete and production-ready.`;
}

export function buildReviewPrompt(): string {
  return `Review the current project:

1. Check all tests pass
2. Verify code quality
3. Ensure documentation is complete
4. Check for security issues
5. Verify the app matches the original requirements

Report findings and any issues that need fixing.`;
}
