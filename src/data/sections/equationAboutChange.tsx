import React, { useRef, useState, type ReactElement } from "react";
import { StackLayout } from "@/components/layouts";
import { Block } from "@/components/templates";
import {
    EditableH2,
    EditableParagraph,
    InlineFormula,
    InlineScrubbleNumber,
    InlineSpotColor,
    InlineTrigger,
    InlineClozeChoice,
    InlineFeedback,
    InteractionHintSequence,
} from "@/components/atoms";
import { Figure } from "@/components/molecules";
import { useVar, useSetVar } from "@/stores";
import { clamp, useSpring, type Vec2 } from "@/lib/motion";
import {
    getVariableInfo,
    numberPropsFromDefinition,
    choicePropsFromDefinition,
    spotColorPropsFromDefinition,
} from "../variables";

// ── Domain model: Newton cooling, dT/dt = -k (T - room) ──────────────────────

const COOLING_RATE = 0.15; // per minute
const ROOM_TEMP = 20; // °C
const T_MIN = 20;
const T_MAX = 100;
const TIME_MAX = 24; // minutes
const DEFAULT_SEED_TIME = 2;
const DEFAULT_SEED_TEMP = 88;

const temperatureAt = (time: number, seedTime: number, seedTemp: number) =>
    ROOM_TEMP + (seedTemp - ROOM_TEMP) * Math.exp(-COOLING_RATE * (time - seedTime));

// ── View constants ───────────────────────────────────────────────────────────

const VIEW_W = 560;
const VIEW_H = 350;
const PAD_LEFT = 56;
const PAD_RIGHT = 26;
const PAD_TOP = 44;
const PAD_BOTTOM = 54;
const PLOT_W = VIEW_W - PAD_LEFT - PAD_RIGHT; // 478
const PLOT_H = VIEW_H - PAD_TOP - PAD_BOTTOM; // 252
const PLOT_BOTTOM = PAD_TOP + PLOT_H;

const INK = "#334155";
const INK_STRUCTURE = "#64748B";
const INK_QUIET = "#CBD5E1";
const ACCENT = "#62D0AD"; // the solution curve and its draggable start
const RATE = "#F7B23B"; // the rate dT/dt: every stroke of the direction field
const ROOM = "#8E90F5"; // room temperature, 20 °C

const xOf = (time: number) => PAD_LEFT + (time / TIME_MAX) * PLOT_W;
const yOf = (temp: number) => PAD_TOP + ((T_MAX - temp) / (T_MAX - T_MIN)) * PLOT_H;

const ARROW_TIMES = [1.5, 4.5, 7.5, 10.5, 13.5, 16.5, 19.5, 22.5];
const ARROW_TEMPS = [26, 36, 46, 56, 66, 76, 86, 96];

function solutionPath(seedTime: number, seedTemp: number): string {
    const points: string[] = [];
    for (let time = 0; time <= TIME_MAX + 0.001; time += 0.25) {
        const temp = temperatureAt(time, seedTime, seedTemp);
        if (temp > T_MAX) continue;
        points.push(`${xOf(time).toFixed(2)},${yOf(temp).toFixed(2)}`);
    }
    return points.join(" ");
}

function CoolingFieldDrawing() {
    const setVar = useSetVar();
    const seedTime = useVar<number>("coolingSeedTime", DEFAULT_SEED_TIME);
    const seedTemp = useVar<number>("coolingSeedTemp", DEFAULT_SEED_TEMP);

    const [dragging, setDragging] = useState(false);
    const [hovered, setHovered] = useState(false);
    const svgRef = useRef<SVGSVGElement>(null);

    const handleScale = useSpring(dragging || hovered ? 1.15 : 1, {
        stiffness: 400,
        damping: 26,
    });

    const svgPointFromEvent = (event: React.PointerEvent): Vec2 => {
        const svg = svgRef.current;
        if (!svg) return { x: 0, y: 0 };
        const rect = svg.getBoundingClientRect();
        return {
            x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
            y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
        };
    };

    const handlePointerMove = (event: React.PointerEvent<SVGCircleElement>) => {
        if (!dragging) return;
        const point = svgPointFromEvent(event);
        const time = ((point.x - PAD_LEFT) / PLOT_W) * TIME_MAX;
        const temp = T_MAX - ((point.y - PAD_TOP) / PLOT_H) * (T_MAX - T_MIN);
        setVar("coolingSeedTime", Math.round(clamp(time, 0, 22) * 2) / 2);
        setVar("coolingSeedTemp", Math.round(clamp(temp, 24, 96)));
    };

    const seedX = xOf(seedTime);
    const seedY = yOf(seedTemp);

    return (
        <svg
            ref={svgRef}
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className="block w-full"
            role="img"
            aria-label="Direction field for a cooling cup with a draggable starting point"
        >
            <defs>
                <filter id="cooling-seed-shadow" x="-50%" y="-50%" width="200%" height="200%">
                    <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodColor="#0F172A" floodOpacity="0.25" />
                </filter>
            </defs>

            {/* Readouts */}
            <g fontSize="12" style={{ fontVariantNumeric: "tabular-nums" }}>
                <text x={PAD_LEFT} y="26" fill={INK}>
                    every arrow obeys <tspan fill={RATE}>dT/dt</tspan> = −0.15 (
                    <tspan fill={ACCENT}>T</tspan> − <tspan fill={ROOM}>20</tspan>)
                </text>
                <text x={VIEW_W - PAD_RIGHT} y="26" fill={ACCENT} textAnchor="end">
                    {`start: ${seedTemp.toFixed(0)} °C at ${seedTime.toFixed(1)} min`}
                </text>
                <text x={PAD_LEFT - 10} y="34" fill={INK_STRUCTURE} textAnchor="end">
                    °C
                </text>
            </g>

            {/* Grid */}
            {[20, 40, 60, 80, 100].map((temp) => (
                <g key={`temp-${temp}`}>
                    <line
                        x1={PAD_LEFT}
                        y1={yOf(temp)}
                        x2={PAD_LEFT + PLOT_W}
                        y2={yOf(temp)}
                        stroke={INK_QUIET}
                        strokeWidth="1.5"
                    />
                    <text
                        x={PAD_LEFT - 10}
                        y={yOf(temp) + 4}
                        fill={INK_STRUCTURE}
                        fontSize="12"
                        textAnchor="end"
                        style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                        {temp}
                    </text>
                </g>
            ))}
            {[0, 6, 12, 18, 24].map((time) => (
                <g key={`time-${time}`}>
                    <line
                        x1={xOf(time)}
                        y1={PAD_TOP}
                        x2={xOf(time)}
                        y2={PLOT_BOTTOM}
                        stroke={INK_QUIET}
                        strokeWidth="1.5"
                    />
                    <text
                        x={xOf(time)}
                        y={PLOT_BOTTOM + 20}
                        fill={INK_STRUCTURE}
                        fontSize="12"
                        textAnchor={time === TIME_MAX ? "end" : "middle"}
                        style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                        {time}
                    </text>
                </g>
            ))}
            <text
                x={PAD_LEFT + PLOT_W / 2}
                y={VIEW_H - 12}
                fill={INK_STRUCTURE}
                fontSize="12"
                textAnchor="middle"
            >
                minutes
            </text>

            {/* Room temperature line — the floor every curve sinks towards */}
            <line
                x1={PAD_LEFT}
                y1={PLOT_BOTTOM}
                x2={PAD_LEFT + PLOT_W}
                y2={PLOT_BOTTOM}
                stroke={ROOM}
                strokeWidth="2"
                strokeLinecap="round"
            />
            <text x={PAD_LEFT + 10} y={PLOT_BOTTOM - 8} fill={ROOM} fontSize="12">
                room 20 °C
            </text>

            {/* The direction field: each arrow is the rate the equation demands there */}
            {ARROW_TIMES.map((time) =>
                ARROW_TEMPS.map((temp) => {
                    const rate = -COOLING_RATE * (temp - ROOM_TEMP); // °C per minute
                    const slope = (rate * -PLOT_H) / (T_MAX - T_MIN) / (PLOT_W / TIME_MAX);
                    const length = 11;
                    const norm = Math.sqrt(1 + slope * slope);
                    const dx = length / norm;
                    const dy = (length * slope) / norm;
                    const cx = xOf(time);
                    const cy = yOf(temp);
                    return (
                        <line
                            key={`arrow-${time}-${temp}`}
                            x1={cx - dx}
                            y1={cy - dy}
                            x2={cx + dx}
                            y2={cy + dy}
                            stroke={RATE}
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            opacity="0.9"
                        />
                    );
                }),
            )}

            {/* Ghost of the starting curve — the before-state to compare against */}
            <polyline
                points={solutionPath(DEFAULT_SEED_TIME, DEFAULT_SEED_TEMP)}
                fill="none"
                stroke={INK_QUIET}
                strokeWidth="2"
                strokeDasharray="5 5"
                strokeLinecap="round"
            />

            {/* The solution curve growing out of the seed */}
            <polyline
                points={solutionPath(seedTime, seedTemp)}
                fill="none"
                stroke={ACCENT}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            {/* Draggable seed */}
            <g transform={`translate(${seedX} ${seedY}) scale(${handleScale})`}>
                <circle r="9" fill={ACCENT} filter="url(#cooling-seed-shadow)" />
            </g>
            <circle
                cx={seedX}
                cy={seedY}
                r="24"
                fill="transparent"
                style={{ cursor: dragging ? "grabbing" : "grab", touchAction: "none" }}
                onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    setDragging(true);
                }}
                onPointerMove={handlePointerMove}
                onPointerUp={() => setDragging(false)}
                onPointerCancel={() => setDragging(false)}
                onPointerEnter={() => setHovered(true)}
                onPointerLeave={() => setHovered(false)}
            />
        </svg>
    );
}

function CoolingFieldFigure() {
    const setVar = useSetVar();
    return (
        <Figure
            id="cooling-direction-field"
            onReset={() => {
                setVar("coolingSeedTime", DEFAULT_SEED_TIME);
                setVar("coolingSeedTemp", DEFAULT_SEED_TEMP);
            }}
            caption="Each short stroke is the direction the equation demands at that spot. Drag the teal dot anywhere and the curve follows the strokes away from it; the dashed curve marks where it started."
        >
            <CoolingFieldDrawing />
            <InteractionHintSequence
                hintKey="cooling-field-seed-drag"
                steps={[
                    {
                        gesture: "drag",
                        label: "Drag the teal dot to a new starting point",
                        position: { x: "17%", y: "23%" },
                        dragPath: {
                            type: "line",
                            startOffset: { x: -6, y: -18 },
                            endOffset: { x: 34, y: 18 },
                        },
                    },
                ]}
            />
        </Figure>
    );
}

function SeedPlacementStatus() {
    const seedTime = useVar<number>("coolingSeedTime", DEFAULT_SEED_TIME);
    const seedTemp = useVar<number>("coolingSeedTemp", DEFAULT_SEED_TEMP);

    const timeReady = seedTime <= 0.5;
    const tempReady = Math.abs(seedTemp - 50) <= 2;

    if (timeReady && tempReady) {
        return (
            <span className="font-medium text-green-600">
                the dot is in place, so the teal curve is now this cup's story
            </span>
        );
    }
    if (!tempReady) {
        return (
            <span className="text-amber-600">
                {`the dot sits at ${seedTemp.toFixed(0)} °C, so slide it up or down until it reads 50 °C`}
            </span>
        );
    }
    return (
        <span className="text-amber-600">
            the height is right, so now slide the dot left until it touches the 0 minute line
        </span>
    );
}

export const equationAboutChangeBlocks: ReactElement[] = [
    <StackLayout key="layout-change-heading" maxWidth="xl">
        <Block id="change-heading" padding="md">
            <EditableH2 id="h2-change-heading" blockId="change-heading">
                An Equation About Change
            </EditableH2>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-change-setup" maxWidth="xl">
        <Block id="change-setup" padding="sm">
            <EditableParagraph id="para-change-setup" blockId="change-setup">
                Nobody measured this cup minute by minute. We only wrote down the rule it
                obeys,{" "}
                <InlineFormula
                    latex="\clr{rate}{\frac{dT}{dt}} = -0.15\,(\clr{soln}{T} - \clr{room}{20})"
                    colorMap={{ rate: "#F7B23B", soln: "#62D0AD", room: "#8E90F5" }}
                />
                , which says the cooling is quickest when the gap to the room is widest.
                Pour your cup at{" "}
                <InlineScrubbleNumber
                    varName="coolingSeedTemp"
                    {...numberPropsFromDefinition(getVariableInfo('coolingSeedTemp'))}
                    formatValue={(v) => `${v.toFixed(0)} °C`}
                />{" "}
                by dragging the teal dot anywhere in the figure, and watch a curve grow out
                of it.
            </EditableParagraph>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-change-field" maxWidth="xl">
        <Block id="change-field" padding="sm" hasVisualization>
            <CoolingFieldFigure />
        </Block>
    </StackLayout>,

    <StackLayout key="layout-change-reflection" maxWidth="xl">
        <Block id="change-reflection" padding="sm">
            <EditableParagraph id="para-change-reflection" blockId="change-reflection">
                The{" "}
                <InlineSpotColor
                    id="spot-change-strokes"
                    varName="rateOfChange"
                    {...spotColorPropsFromDefinition(getVariableInfo('rateOfChange'))}
                >
                    strokes
                </InlineSpotColor>{" "}
                never move, because the rule never changes. Your dot does, and
                every place you put it grows a different curve out of the same strokes. One
                equation, then, holds a whole family of answers, and the starting point
                decides which one belongs to you.
            </EditableParagraph>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-change-question" maxWidth="xl">
        <Block id="change-question" padding="md">
            <EditableParagraph id="para-change-question" blockId="change-question">
                Someone pours a cup at{" "}
                <InlineTrigger id="trigger-change-pour-sixty" varName="coolingSeedTemp" value={60}>
                    60 °C
                </InlineTrigger>{" "}
                and forgets it on the desk. Twelve minutes
                later the curve puts it closest to{" "}
                <InlineFeedback
                    varName="answerFieldRead"
                    correctValue="27 °C"
                    position="terminal"
                    successMessage="— yes, and notice how little is left of the original gap to the room"
                    failureMessage="— not that one."
                    hint="the curve flattens as it nears the room line, so most of the drop happens early"
                    visualizationHint={{
                        blockId: "change-field",
                        hintKey: "cooling-field-feedback-hint",
                        label: "Discover it yourself",
                        resetVars: { coolingSeedTime: 2, coolingSeedTemp: 88 },
                        steps: [
                            {
                                gesture: "drag",
                                label: "Drag the teal dot down to 60 °C",
                                position: { x: "17%", y: "23%" },
                                completionVar: "coolingSeedTemp",
                                completionValue: 60,
                                completionTolerance: 3,
                            },
                            {
                                gesture: "drag-horizontal",
                                label: "Slide it back to 0 minutes, then read the curve above the 12 minute line",
                                position: { x: "14%", y: "50%" },
                                completionVar: "coolingSeedTime",
                                completionValue: 0,
                                completionTolerance: 0.6,
                            },
                        ],
                    }}
                >
                    <InlineClozeChoice
                        varName="answerFieldRead"
                        correctAnswer="27 °C"
                        options={["27 °C", "45 °C", "60 °C"]}
                        {...choicePropsFromDefinition(getVariableInfo('answerFieldRead'))}
                    />
                </InlineFeedback>.
            </EditableParagraph>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-change-question-place" maxWidth="xl">
        <Block id="change-question-place" padding="md">
            <EditableParagraph id="para-change-question-place" blockId="change-question-place">
                Now grow a curve of your own. Put the teal dot at the very start of the
                clock, with the cup poured at{" "}
                <InlineScrubbleNumber
                    varName="coolingSeedTemp"
                    {...numberPropsFromDefinition(getVariableInfo('coolingSeedTemp'))}
                    formatValue={(v) => `${v.toFixed(0)} °C`}
                />{" "}
                — right now <SeedPlacementStatus />. Follow your curve down: it slips below
                30 °C after roughly{" "}
                <InlineFeedback
                    varName="answerFieldDropBelow"
                    correctValue="8 minutes"
                    position="terminal"
                    successMessage="— yes, and a hotter cup would need longer to reach the same line"
                    failureMessage="— look again."
                    hint="find where your curve passes the 30 °C gridline, then read the minutes below it"
                    visualizationHint={{
                        blockId: "change-field",
                        hintKey: "cooling-field-place-hint",
                        label: "Discover it yourself",
                        resetVars: { coolingSeedTime: 2, coolingSeedTemp: 88 },
                        steps: [
                            {
                                gesture: "drag",
                                label: "Drag the teal dot down to 50 °C",
                                position: { x: "17%", y: "23%" },
                                completionVar: "coolingSeedTemp",
                                completionValue: 50,
                                completionTolerance: 2,
                            },
                            {
                                gesture: "drag-horizontal",
                                label: "Slide it left to 0 minutes, then follow the curve to the 30 °C line",
                                position: { x: "14%", y: "50%" },
                                completionVar: "coolingSeedTime",
                                completionValue: 0,
                                completionTolerance: 0.6,
                            },
                        ],
                    }}
                >
                    <InlineClozeChoice
                        varName="answerFieldDropBelow"
                        correctAnswer="8 minutes"
                        options={["3 minutes", "8 minutes", "20 minutes"]}
                        {...choicePropsFromDefinition(getVariableInfo('answerFieldDropBelow'))}
                    />
                </InlineFeedback>.
            </EditableParagraph>
        </Block>
    </StackLayout>,
];
