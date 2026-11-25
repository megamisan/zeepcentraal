---
title: Actions
description: Blocks acting on the player or spawning objects.
editPath: wiki/level-editor/v18-logic/actions.md
---

## Block 2417 – Toggler Logic Block :tabler-icon{name="eye-off" class="inline-block size-6"}

Allows to dynamically hide at most 8 blocks in the level.

Port|Name|Usage
---|---|---
Input 1|Trigger|Hides the selected blocks when a positive value is set.

## Block 2427 – Death Logic Block :tabler-icon{name="skull" class="inline-block size-6"}

Allows to instantly kill the selected player or all players.

Port|Name|Usage
---|---|---
Input 1|Trigger|Trigger the death on a 0 to 1 transition.

## Block 2443 – Parking Logic Block :tabler-icon{name="parking" class="inline-block size-6"}

Allows two activate the parking blocks behavior dynamically. This can help allowing players to be slow.

Port|Name|Usage
---|---|---
Input 1|Trigger|Activate parking mode when 1.

## Block 2446 – Force Giver Logic Block (Advanced) :tabler-icon{name="logic-force" class="inline-block size-6"}

Allows to change a Zeep's motion: either its linear velocity or its angular velocity. Its two main block properties answers the questions:

1. “Coordinate System”: in which direction to add momentum?
2. “Force Type”: how munch momentum to add?

When active, particle effects can also be shown:
Name | Effect
--- | ---
None | No additional player effect
Booster | Boost effect according to player settings
Slowster | Slow particles
Feather | Feather and fan effects; enables fan trails on a pure rising edge and disables them on a pure falling edge
Flying | Flying particles
Fan | Flying and fan effects; fan trails are disabled on both pure rising and falling edges

Port|Name|Usage
---|---|---
Input 1|Trigger|Applies the configured force when set to 1.
Input 2|X|X axis, can be specified as static value in block property, with a non-zero value.
Input 3|Y|Y axis, can be specified as static value in block property, with a non-zero value.
Input 4|Z|Z axis, can be specified as static value in block property, with a non-zero value.

All axis values are divided by 10k before use.

### Coordinate System

Mode | Motion | Effect
--- | --- | ---
Local | Linear | Follow the Zeep's orientation. A forward push follows its nose, even if it's upside down or sliding.
World | Linear | Follow the level's orientation. An upward push (Y) stays vertical regardless of the Zeep's orientation.
Velocity | Linear | Forward axis follows the current velocity vector. A positive Z value accelerates in that direction; a negative value brakes. It's not necessarily the Zeep's nose direction. See (Simple Telemetry)[/wiki/level-editor/v18-logic/signal-generators#block-2440-simple-telemetry-logic-block]
Local rotation | Angular | Follow the Zeep's axes. An angle around X makes the Zeep roll.
World rotation | Angular | Follow the level's axes. The result really depends on the current Zeep rotation.

See also (Coordinate systems)[/wiki/level-editor/v18-logic#coordinate-systems].

> TODO: Visual examples with a graph like simple telemetry

### Force Type – for linear velocity

In the following table, let `V` be the \[X Y Z\] vector provided to the block, `m` the Zeep's mass, and `Δt` the physics step duration (1/90th of a second).

Mode | Effect per step | Depends on mass?
--- | --- | ---
Acceleration | Adds `V × Δt` to velocity. | No
Force | Adds `V × Δt / m` to velocity. | Yes: heavier = less effect
Impulse | Adds `V / m` to velocity. | Yes
Velocity change | Directly adds `V` to velocity. | No

As can be noted from the formulas, “Impulse” and “Velocity change” are applied “as is” and can become very powerful if the giver keep being active. To provide sustained thrust like boosters, it is recommended to use “Acceleration” and “Force”. 

Some examples:
* Thruster toward the Zeep's front: `Acceleration` + `Local`, with positive Z.
* Brake opposite to movement, even while sliding: `Acceleration` + `Velocity`, with negative Z.
* One-time boost: `Velocity change` + chosen coordinates, with activation for a single step.

### Force Type – for angular velocity

In the following table, let `τ` be the torque vector from the provided \[X Y Z\], `I` the rotational inertia, and `Δt` the physics step duration.

Mode | Effect per step | Unit | Depends on inertia?
--- | --- | --- | ---
Acceleration | Adds `τ × Δt` to angular velocity. | radians per second. | No
Force | Adds `τ × Δt / I` to angular velocity. | Torque (Newton-meters) normalized by rotational resistance. | Yes: larger/heavier = less rotation
Impulse | Adds `τ / I` to angular velocity. | Angular momentum (kilogram-meters²/second) normalized by rotational resistance. | Yes
Velocity change | Directly adds `τ` to angular velocity (rad/s). | radians. | No

Some examples:
* To barrel-roll the Zeep: `Acceleration` + `Local rotation`, with X-axis torque around `5000` to `10000`.
* To flip the Zeep upside-down gently: `Velocity change` + `World rotation`, with X-axis torque around `50000` for one step.
* To make spin uncontrollable: `Velocity change` + any rotation, with high values — it accumulates every step.

## Block 2448 – Dynamic Light Logic Block (Advanced) :tabler-icon{name="bulb" class="inline-block size-6"}

Allows to configure a fixed dynamic light. It can be configured as either a spot light or a point light, with our without volumetric lighting.
When configured as a spot light, the overture angle controlling the light cone is added to the available options.

Port|Name|Range|Usage
---|---|---|---
Input 1|I|–|Light intensity, in 100 unit, overriding the specified value in block property, with a non-zero value.
Input 2|R|0–255|Red color value.
Input 3|G|0–255|Green color value.
Input 4|B|0–255|Blue color value.
Input 5|S|–|Illuminated range, in 100 unit, overriding the specified value in block property, with a non-zero value.
Input 6|A|100–17900|Cone angle, in degrees ×100, for spot light, overriding the specified value in block property, with a non-zero value.

The cone angle value is clamped to the allowed range. A non-positive intensity disables the light.

> TODO: 2D demo with defaults: R=100000, A=90000, I=1000. Just for the shape. Shows both cases and allow changing rotation angle.

## Block 2449 – Property Multiplier Logic Block (Advanced) :tabler-icon{name="tool" class="inline-block size-6"}

Allows to change the vehicle physics configuration, for all players or a selected one. It contains many configurations.

Port|Name|Usage
---|---|---
Input 1|Trigger|Applies the configured multipliers when set to 1.
Input 2|I|Invert the behavior of the Trigger. Allows to have activated by default behavior.

It can adjust, non exhaustively:
* the forces applied when using arms up and brake;
* the rotational speeds outside of ground and limits;
* the friction with surfaces;
* the suspensions.

## Block 2450 – State Changer Logic Block :tabler-icon{name="refresh" class="inline-block size-6"}

Allows to change the state of the Zeep like when traversing a changer gate. It can affect all players at the same time.

Port|Name|Usage
---|---|---
Input 1|Trigger|Applies the configured multipliers when transitioning from 0 to 1.
Input 2|S|The new state to set. An invalid value is ignored.

Available states:
* 0=Normal
* 1=Soap
* 2=Off-road
* 3=Paraglider
* 4=Bulldozer

## Block 2451 – Physics Cannon Logic Block :tabler-icon{name="logic-cannon" class="inline-block size-6"}

Allows the spawning of selected physics objects. It is a configurable generalization of the existing physics spawners.
These properties can be configured:
* initial velocity (force), with an optional randomized offset for each axis;
* initial rotation angles, specifics or all randomized;
* object lifetime.

Port|Name|Usage
---|---|---
Input 1|Trigger|Applies the configured multipliers when transitioning from 0 to 1.
Input 2|I|The object to spawn, overriding the specified value in block properties, with a non-zero value.

Available objects:
Index | Name
--- | ---
1 | `Hooibaal Dynamic`
2 | `Fridge Dynamic`
3 | `Boulder`
4 | `Frikandel`
5 | `Bitterbal`
6 | `Frietje 1`
7 | `Frietje 2`
8 | `Frietje 3`
9 | `Cat`
10 | `Bowling Pin`
11 | `Tumbleweed`
12 | `Trash Can`
13 | `Pakje Dynamic - Cube`
14 | `Pakje Dynamic - Cylinder`
15 | `Pakje Dynamic - Flat`
16 | `Pakje Dynamic - Long`
17 | `Pakje Dynamic - Tall`
18 | `Pakje Dynamic - Wedge`
19 | `Santa Sled`
20 | `Snowman`
21 | `Betonblok Eind`
22 | `Betonblok Rond`
23 | `Betonblok Streep`
24 | `Betonblok`
25 | `Dranghek`
26 | `Geleidebaken Met Lampje`
27 | `Geleidebaken`
28 | `Pion Kaal`
29 | `Pion Streepjes`
30 | `WC`
31 | `Wegafzetting Met Pijl Links`
32 | `Wegafzetting Met Pijl Rechts`
33 | `Wegafzetting Met Werken Bordje`
34 | `Wegafzetting Zonder Bord`
35 | `Author Medal Metal`
36 | `Author Medal`
37 | `Bronze Medal Metal`
38 | `Bronze Medal`
39 | `Coin`
40 | `Gold Medal Metal`
41 | `Gold Medal`
42 | `Silver Medal Metal`
43 | `Silver Medal`
44 | `Supercoin`
45 | `LogicBall - 10kg`
46 | `LogicBall - 100kg`
47 | `LogicBall - 1000kg`
48 | `LogicBall - Deadly 1000kg`
49 | `LogicBall - Deadly Ice 1000kg Variant`
50 | `LogicBall - Ice 10kg Variant`
51 | `LogicBall - Ice 100kg Variant`
52 | `LogicBall - Ice 1000kg Variant`
53 | `LogicBall Small - 2kg Basketball`
54 | `LogicBall Small - 5kg Golf Ball`
55 | `LogicBall Small - 5kg Puck`
56 | `LogicBall Small - 5kg`
57 | `LogicBall Small - Ice 2kg Basketball`
58 | `LogicBall Small - Ice 5kg Golf Ball`
59 | `LogicBall Small - Ice 5kg Puck`
60 | `LogicBall Small - Ice 5kg Variant`
61 | `LogicBall Small - Marble 31kg`
62 | `LogicBall Small - Marble Ice 31kg Variant`
63 | `Dynamic Pumpkin Face 1`
64 | `Dynamic Pumpkin Face 2`
65 | `Dynamic Pumpkin`
66 | `Hooibaal Dynamic Barbed`
67 | `Small Lantern Blue`
68 | `Small Lantern Green`
69 | `Small Lantern Sodium`
70 | `Small Lantern White`
71 | `Wooden Bench`
72 | `Loose Ghost`
73 | `Deacon Mayflower 1`
74 | `Deacon Mayflower Slippery 1`
75 | `Rigid Zeepkist 1`
76 | `Rigid Zeepkist Slippery 1`
77 | `McCall Montpellier 1`
78 | `McCall Montpellier Slippery 1`
79 | `Rigid Tubeframe Zeepkist 1`
80 | `Rigid Tubeframe Zeepkist Slippery 1`
81 | `100 - Tire Barrier Arrow Red White`
82 | `100 - Tire Barrier Check Red White`
83 | `100 - Tire Barrier Bobo Red`
84 | `100 - Tire Barrier Black Red White`
85 | `100 - Tire Barrier Long Red White`
86 | `50 - Big Wheel Stack Black`
87 | `1 - Tire Stack Black White`
88 | `1 - Tire Stack Black`
89 | `Creature Dynamic`
90 | `Monorail Loco Freight Green`
91 | `Monorail Loco NM - Yellow Blue`
92 | `Monorail Loco Steam - Black`

## Block 2514 – GUI Writer Logic Block :tabler-icon{name="pencil" class="inline-block size-6"}

Allows to write two lines of text on the user screen. The text lines can be customized with four input signals.

Port|Name|Usage
---|---|---
Input 1|V1|Signal for `value1`.
Input 2|V2|Signal for `value2`.
Input 3|V3|Signal for `value3`.
Input 4|V4|Signal for `value4`.
Input 5|D|Ask the block to render the lines. Active when positive.
Input 6|C|Ask the block to clear the lines. Active on a transition from 0 to 1. Clears on the next tick.

::content-alert{type="important" title="Warning"}
At most, only one GUI Writer Block should be active at a time. There can be two active if they write separate line.
For example, if writer 1 have only line 1 specified and writer 2 have only line 2 specified. It allows for a maximum of 8 displayed values.
::

### Value placeholders

To insert the input values into the outputted text, placeholders must be present is the configured text line. A placeholder has one of the two formats:
`[value<n>]` or `[value<n>:<format>]`. Where `<n>` is the value number (1 to 4) and `format` is the output format, taken from the following list:

* hexrgb: Format the value as hexadecimal color, takes an integer between 0 and 16777216;
* hex: Format the value as an hexadecimal byte, taking an integer between 0 and 255;
* rgb: Format the value as an HTML color, see below;
* rgba: Format the value as an HTML color with alpha channel, see below;
* hsv: Convert the value to RGB and format the result as an RGB color, see below;
* hsva: Convert the value to RGB and format the result as an RGB color with alpha channel, see below;
* div100: Divide the value by 100, showing at most two decimals;
* div10000: Divide the value by 10000, showing at most four decimals;
* unicode: Convert the value to an Unicode character;
* pad3: Pad the value with zeros to at least three characters;
* sign: Format the value in a way to always have a sign;
* time: Format the value, a number of physics ticks, into a human readable time duration.

Color components are specified in decimal respecting these patterns: RRRGGGBBB, HHHSSSVVV, with a alpha channel added at the end as AAA. R, G, B, S, V and A must be in the range \[0, 255\[. H in the range \[0, 360\[.

::content-alert{type="important" title="Warning"}
Time format currently have an issue providing the expected value. Off by 1/9000s per tick.
::

The placeholder values can also be used in text formatting, like changing the color or the size. See (Sign Text)[/wiki/level-editor/sign-text] for more information about formating.

> TODO: Interactive example for each format
