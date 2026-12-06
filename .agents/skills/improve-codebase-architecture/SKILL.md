---
name: improve-codebase-architecture
description: Apply Matt Pocock’s deep-module review workflow when assessing module interfaces or proposing an AlpNav architecture improvement.
---

# Review module design

Start at the caller in the requested area. For an open-ended review, use recent changes to find repeated maintenance work. Read the relevant project notes before proposing changes to architecture.

Trace one behaviour through its interface, implementation, and tests. Include what the caller must know about ordering, units, errors, and data shape. Look for knowledge repeated across callers. For example, the resort catalog exposes each resort’s overlay loader. Check whether map callers can use that operation without learning a provider’s parsing rules.

Apply the deletion test to a proposed or existing module. If removing it would spread the same decisions across callers, its interface earns its place. If removing it just removes a layer of forwarding, consider simplifying. Introduce an adapter where implementations actually vary.

For each candidate, identify the affected callers, the decision the module could own, and a behaviour that can be tested through its public interface. Explain what future change would become local. In a review, present the smallest worthwhile candidate for discussion before starting a refactor.
