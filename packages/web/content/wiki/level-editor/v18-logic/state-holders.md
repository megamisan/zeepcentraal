---
title: State holders
description: Blocks keeping some kind of state between ticks.
editPath: wiki/level-editor/v18-logic/state-holders.md
---

## Block 2431 – Simple Memory Logic Block :tabler-icon{name="memory" class="inline-block size-6"}

Allows to save a value to use later. The received value is saved when the write signal is set.
The initial signal in the internal state can be set in block properties.

Port|Name|Usage
---|---|---
Input 1|New value|The new signal to save.
Input 2|Allow write|When 1, save the new signal to the internal state.
Output 3|Value|Emits the signal saved into the internal state.

::content-alert{type="notice" title="Timings"}
The new value is saved before emitting the current value. Thus it acts as a passthrough when “Allow write” is set to 1.
::

:memory-demo

## Block 2432 – Cheese Memory Logic Block :tabler-icon{name="memory45" class="inline-block size-6"}

Allows the same behavior as the “Simple Memory Logic Block”. However, the value is not reset between runs. Only at the start of the round.

:memory-demo{cheese=true}

## Block 2433 – Resettable Ticker Logic Block :tabler-icon{name="logic-reset-ticker" class="inline-block size-6"}

Allows counting ticks from when the reset trigger is triggered on a 0 to 1 signal transition.

:reset-ticker-demo

## Block 2434 – Counter Logic Block :tabler-icon{name="logic-counter" class="inline-block size-6"}

Allows counting with increment and decrement trigger.

In the block properties, two reset-to-zero thresholds can be activated:
* A minimum value which must be a negative number to apply;
* A maximum value which must be a positive number to apply.

Port|Name|Usage
---|---|---
Input 1|Increment|Increments the internal signal by one on a 0 to 1 transition.
Input 2|Decrement|Decrements the internal signal by one on a 0 to 1 transition.
Input 3|Reset|Resets the internal signal to zero on a 0 to 1 transition.
Output 4|Value|Emits the signal saved into the internal state.

:counter-demo

## Block 2435 – Toggle Latch Logic Block :tabler-icon{name="toggle-left" class="inline-block size-6"}

Allows to toggle an internal binary state – 0=inactive, 1=active. When triggered by a 0 to 1 transition on input, invert the internal state.
Initial state can be configured to be active in block properties.

:latch-demo

## Block 2444 – Timer Logic Block :tabler-icon{name="logic-timer" class="inline-block size-6"}

Allows to create a countdown timer. It is decremented on each ticks until zero. When reaching zero, sends a pulse.

Port|Name|Usage
---|---|---
Input 1|Initial|The loaded signal on start trigger. Can be overridden in block properties.
Input 2|Start|Sets the internal counter to the initial signal on a 0 to 1 transition.
Output 3|End|The end pulse signal when counter gets to zero.

::content-alert{type="notice" title="Timings"}
The start trigger is resolved after the end pulse has been generated.
::

::content-alert{type="important" title="Initial value"}
If you input a negative value as initial signal, the timer will wrap around the whole integer range and it would never work in a timely fashion. So, **always use positive value**.
::

:timer-demo
