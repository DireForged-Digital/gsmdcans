# Proposal

## Why

<!-- Explain the motivation for this change in 1-2 sentences. What problem does this solve? Why now? -->

## Tier

<!-- patch | full, and one line on why. Patch: no new dependency, no public interface or data model change, at most one capability. -->

## What Changes

<!-- Bullets. Mark **BREAKING** changes. -->

## Capabilities

### New Capabilities
<!-- Capabilities being introduced. Name each capability for a cohesive system
    behavior that can own related requirements as the system evolves. Do not name
    implementation tasks or proposal sections. Avoid broad catch-all names. Use
    kebab-case for path segments you introduce (e.g., user-auth or identity/user-auth)
    that follow the project's existing spec organization. Each creates
    specs/<capability-path>/spec.md. -->
- `<name>`: <!-- behavior -->

### Modified Capabilities
<!-- Existing capabilities whose REQUIREMENTS are changing (not just implementation).
     Only list here if spec-level behavior changes. Each needs a delta spec file.
     Use the exact existing path under openspec/specs/. Leave empty if no requirement
     changes. A change with no capabilities at all (pure refactor, tooling, docs)
     must set `skip_specs: true` in its .openspec.yaml - openspec validate rejects
     a zero-delta change without that marker. Do not invent a requirement just to
     satisfy validation. A skip_specs bug fix lists here the living-spec scenarios
     the code violates, unchanged. -->
- `<existing-path>`: <!-- requirement change -->

## Libraries & Tools

<!-- No libraries → replace the table with: None -->

| Library / Tool | Version | Used for |
|----------------|---------|----------|
| <!-- name --> | <!-- from the project's manifest/lock files --> | <!-- purpose --> |

## Docs Impact

<!-- Every doc file to update (such as README, docs/, docs/adr/, AGENTS.md, a SKILL.md), or "none". -->

## Screens

<!-- Every screen a user sees that this change adds, changes or removes: `<screen-id>: new | modified | removed`. Use the ids in openspec/design/screens/. None → "none" (no mock step). -->
