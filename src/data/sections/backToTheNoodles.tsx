import React, { useRef, useState, type ReactElement } from "react";
import { StackLayout, SplitLayout } from "@/components/layouts";
import { Block } from "@/components/templates";
import {
    EditableH2,
    EditableParagraph,
    InlineFormula,
    InlineScrubbleNumber,
    InlineTrigger,
    InlineLinkedHighlight,
    InlineClozeInput,
    InlineClozeChoice,
    InlineFeedback,
    InteractionHintSequence,
} from "@/components/atoms";
import { Figure, FormulaBlock } from "@/components/molecules";
import { useVar, useSetVar } from "@/stores";
import { clamp, useSpring, type Vec2 } from "@/lib/motion";
import {
    getVariableInfo,
    numberPropsFromDefinition,
    clozePropsFromDefinition,
    choicePropsFromDefinition,
    linkedHighlightPropsFromDefinition,
    scrubVarsFromDefinitions,
} from "../variables";

// ── Domain model ─────────────────────────────────────────────────────────────

const COOLING_RATE = 0.15;
const ROOM_TEMP = 20;
const EAT_TEMP = 45;
const T_MIN = 20;
const T_MAX = 100;
const TIME_MAX = 30;
const DEFAULT_START = 88;
const MIN_START = 55;
const MAX_START = 95;

const tempAt = (time: number, start: number) =>
    ROOM_TEMP + (start - ROOM_TEMP) * Math.exp(-COOLING_RATE * time);

const readyTime = (start: number) =>
    Math.log((start - ROOM_TEMP) / (EAT_TEMP - ROOM_TEMP)) / COOLING_RATE;

// ── Shared view scale: BOTH figures map temperature to the same pixels ───────

const VIEW_W = 360;
const VIEW_H = 340;
const TEMP_TOP = 40; // y for 100 °C
const TEMP_BOTTOM = 280; // y for 20 °C
const tempY = (temp: number) =>
    TEMP_TOP + ((T_MAX - temp) / (T_MAX - T_MIN)) * (TEMP_BOTTOM - TEMP_TOP);

const INK = "#334155";
const INK_STRUCTURE = "#64748B";
const INK_QUIET = "#CBD5E1";
const PAPER = "#F1F5F9";
const ACCENT = "#62D0AD";
const PARTNER = "#8E90F5"; // room temperature, 20 °C
const CONSTANT = "#F8A0CD"; // the constant A, the gap the cup started with

const EASE = { transition: "opacity 150ms ease-out, stroke-width 150ms ease-out" };

function useNoodleHighlight() {
    const highlight = useVar<string>("noodleHighlight", "");
    const setVar = useSetVar();
    return {
        highlight,
        dimUnless: (id: string) => (highlight && highlight !== id ? 0.38 : 1),
        hoverProps: (id: string) => ({
            onPointerEnter: () => setVar("noodleHighlight", id),
            onPointerLeave: () => setVar("noodleHighlight", ""),
        }),
    };
}

// ── Left view: the cup and its thermometer (concrete) ────────────────────────

const TUBE_X = 262;

function NoodleCupDrawing() {
    const setVar = useSetVar();
    const start = useVar<number>("noodleStartTemp", DEFAULT_START);
    const { highlight, dimUnless, hoverProps } = useNoodleHighlight();

    const [dragging, setDragging] = useState(false);
    const [hovered, setHovered] = useState(false);
    const svgRef = useRef<SVGSVGElement>(null);

    const handleScale = useSpring(dragging || hovered ? 1.15 : 1, {
        stiffness: 400,
        damping: 26,
    });

    const handlePointerMove = (event: React.PointerEvent<SVGCircleElement>) => {
        if (!dragging || !svgRef.current) return;
        const rect = svgRef.current.getBoundingClientRect();
        const point: Vec2 = {
            x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
            y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
        };
        const temp =
            T_MAX - ((point.y - TEMP_TOP) / (TEMP_BOTTOM - TEMP_TOP)) * (T_MAX - T_MIN);
        setVar("noodleStartTemp", Math.round(clamp(temp, MIN_START, MAX_START)));
    };

    const mercuryTop = tempY(start);
    const startActive = highlight === "start";
    const roomActive = highlight === "roomTemp";
    const steam = clamp((start - 45) / 45, 0, 1);

    return (
        <svg
            ref={svgRef}
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className="block w-full"
            role="img"
            aria-label="A cup of noodles with a thermometer whose level can be dragged"
        >
            <defs>
                <filter id="noodle-handle-shadow" x="-50%" y="-50%" width="200%" height="200%">
                    <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodColor="#0F172A" floodOpacity="0.25" />
                </filter>
            </defs>

            <text
                x={VIEW_W - 24}
                y="24"
                fill={ACCENT}
                fontSize="12"
                textAnchor="end"
                style={{ fontVariantNumeric: "tabular-nums" }}
            >
                {`served at ${start.toFixed(0)} °C`}
            </text>

            {/* The cup */}
            <g opacity={dimUnless("none")} style={EASE}>
                <g opacity={steam} style={{ transition: "opacity 200ms ease-out" }}>
                    {[76, 100, 124].map((x) => (
                        <path
                            key={`steam-${x}`}
                            d={`M ${x} 148 c 8 -14 -8 -22 0 -36`}
                            fill="none"
                            stroke={INK_QUIET}
                            strokeWidth="2"
                            strokeLinecap="round"
                        />
                    ))}
                </g>
                <path
                    d="M 56 150 L 150 150 L 138 262 L 68 262 Z"
                    fill={PAPER}
                    stroke={INK_STRUCTURE}
                    strokeWidth="2"
                    strokeLinejoin="round"
                />
                <line x1="52" y1="150" x2="154" y2="150" stroke={INK_STRUCTURE} strokeWidth="2" strokeLinecap="round" />
                <text x="103" y="302" fill={INK_STRUCTURE} fontSize="12" textAnchor="middle">
                    your cup
                </text>
            </g>

            {/* Room temperature — the same line appears in the graph beside it */}
            <g opacity={dimUnless("roomTemp")} style={EASE} {...hoverProps("roomTemp")}>
                {roomActive && (
                    <line
                        x1="40"
                        y1={tempY(ROOM_TEMP)}
                        x2="246"
                        y2={tempY(ROOM_TEMP)}
                        stroke={PARTNER}
                        strokeWidth="9"
                        opacity="0.28"
                        strokeLinecap="round"
                    />
                )}
                <line
                    x1="40"
                    y1={tempY(ROOM_TEMP)}
                    x2="246"
                    y2={tempY(ROOM_TEMP)}
                    stroke={PARTNER}
                    strokeWidth={roomActive ? 3.5 : 2}
                    strokeDasharray="7 6"
                    strokeLinecap="round"
                    style={EASE}
                />
                <text x="40" y={tempY(ROOM_TEMP) - 10} fill={PARTNER} fontSize="12">
                    room 20 °C
                </text>
            </g>

            {/* Thermometer */}
            <g opacity={dimUnless("start")} style={EASE}>
                <rect
                    x={TUBE_X - 12}
                    y={TEMP_TOP - 12}
                    width="24"
                    height={TEMP_BOTTOM - TEMP_TOP + 24}
                    rx="12"
                    fill="#FFFFFF"
                    stroke={INK_STRUCTURE}
                    strokeWidth="2"
                />
                {[20, 40, 60, 80, 100].map((temp) => (
                    <g key={`tick-${temp}`}>
                        <line
                            x1={TUBE_X + 14}
                            y1={tempY(temp)}
                            x2={TUBE_X + 22}
                            y2={tempY(temp)}
                            stroke={INK_QUIET}
                            strokeWidth="1.5"
                        />
                        <text
                            x={TUBE_X + 26}
                            y={tempY(temp) + 4}
                            fill={INK_STRUCTURE}
                            fontSize="12"
                            style={{ fontVariantNumeric: "tabular-nums" }}
                        >
                            {temp}
                        </text>
                    </g>
                ))}
                {startActive && (
                    <rect
                        x={TUBE_X - 11}
                        y={mercuryTop - 4}
                        width="22"
                        height={TEMP_BOTTOM - mercuryTop + 12}
                        rx="11"
                        fill={ACCENT}
                        opacity="0.28"
                    />
                )}
                <rect
                    x={TUBE_X - 7}
                    y={mercuryTop}
                    width="14"
                    height={TEMP_BOTTOM - mercuryTop + 8}
                    rx="7"
                    fill={ACCENT}
                />
                <circle cx={TUBE_X} cy={TEMP_BOTTOM + 20} r="16" fill={ACCENT} />
            </g>

            <g
                transform={`translate(${TUBE_X} ${mercuryTop}) scale(${handleScale})`}
                opacity={dimUnless("start")}
                style={EASE}
            >
                <circle r="10" fill={ACCENT} filter="url(#noodle-handle-shadow)" />
            </g>
            <circle
                cx={TUBE_X}
                cy={mercuryTop}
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
                onPointerEnter={() => {
                    setHovered(true);
                    setVar("noodleHighlight", "start");
                }}
                onPointerLeave={() => {
                    setHovered(false);
                    setVar("noodleHighlight", "");
                }}
            />
        </svg>
    );
}

// ── Right view: the same temperature, plotted against time (abstract) ────────

const GRAPH_LEFT = 60;
const GRAPH_RIGHT = VIEW_W - 24;
const GRAPH_W = GRAPH_RIGHT - GRAPH_LEFT;
const timeX = (time: number) => GRAPH_LEFT + (time / TIME_MAX) * GRAPH_W;

function NoodleGraphDrawing() {
    const start = useVar<number>("noodleStartTemp", DEFAULT_START);
    const { highlight, dimUnless, hoverProps } = useNoodleHighlight();
    const roomActive = highlight === "roomTemp";
    const startActive = highlight === "start";

    const curve: string[] = [];
    for (let time = 0; time <= TIME_MAX + 0.001; time += 0.25) {
        curve.push(`${timeX(time).toFixed(2)},${tempY(tempAt(time, start)).toFixed(2)}`);
    }
    const ready = readyTime(start);

    return (
        <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className="block w-full"
            role="img"
            aria-label="Temperature against time for the cooling cup"
        >
            <text
                x={VIEW_W - 24}
                y="24"
                fill={ACCENT}
                fontSize="12"
                textAnchor="end"
                style={{ fontVariantNumeric: "tabular-nums" }}
            >
                {`ready after ${ready.toFixed(1)} min`}
            </text>

            {/* Axes */}
            <g opacity={dimUnless("none")} style={EASE}>
                <line x1={GRAPH_LEFT} y1={TEMP_TOP - 8} x2={GRAPH_LEFT} y2={tempY(ROOM_TEMP)} stroke={INK_QUIET} strokeWidth="1.5" />
                {[20, 40, 60, 80, 100].map((temp) => (
                    <text
                        key={`gy-${temp}`}
                        x={GRAPH_LEFT - 10}
                        y={tempY(temp) + 4}
                        fill={INK_STRUCTURE}
                        fontSize="12"
                        textAnchor="end"
                        style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                        {temp}
                    </text>
                ))}
                {[0, 10, 20, 30].map((time) => (
                    <text
                        key={`gx-${time}`}
                        x={timeX(time)}
                        y={tempY(ROOM_TEMP) + 22}
                        fill={INK_STRUCTURE}
                        fontSize="12"
                        textAnchor={time === TIME_MAX ? "end" : "middle"}
                        style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                        {time}
                    </text>
                ))}
                <text x={GRAPH_LEFT + GRAPH_W / 2} y={VIEW_H - 12} fill={INK_STRUCTURE} fontSize="12" textAnchor="middle">
                    minutes
                </text>
                <text x={GRAPH_LEFT - 10} y={TEMP_TOP - 16} fill={INK_STRUCTURE} fontSize="12" textAnchor="end">
                    °C
                </text>
            </g>

            {/* Cool enough to eat */}
            <g opacity={dimUnless("none")} style={EASE}>
                <line
                    x1={GRAPH_LEFT}
                    y1={tempY(EAT_TEMP)}
                    x2={GRAPH_RIGHT}
                    y2={tempY(EAT_TEMP)}
                    stroke={INK_QUIET}
                    strokeWidth="1.5"
                    strokeDasharray="4 5"
                />
                <text x={GRAPH_RIGHT} y={tempY(EAT_TEMP) - 8} fill={INK_STRUCTURE} fontSize="12" textAnchor="end">
                    45 °C, safe to eat
                </text>
            </g>

            {/* Room temperature — the counterpart of the dashed line in the cup view */}
            <g opacity={dimUnless("roomTemp")} style={EASE} {...hoverProps("roomTemp")}>
                {roomActive && (
                    <line
                        x1={GRAPH_LEFT}
                        y1={tempY(ROOM_TEMP)}
                        x2={GRAPH_RIGHT}
                        y2={tempY(ROOM_TEMP)}
                        stroke={PARTNER}
                        strokeWidth="9"
                        opacity="0.28"
                        strokeLinecap="round"
                    />
                )}
                <line
                    x1={GRAPH_LEFT}
                    y1={tempY(ROOM_TEMP)}
                    x2={GRAPH_RIGHT}
                    y2={tempY(ROOM_TEMP)}
                    stroke={PARTNER}
                    strokeWidth={roomActive ? 3.5 : 2}
                    strokeDasharray="7 6"
                    strokeLinecap="round"
                    style={EASE}
                />
                <text x={GRAPH_LEFT + 6} y={tempY(ROOM_TEMP) - 10} fill={PARTNER} fontSize="12">
                    room 20 °C
                </text>
            </g>

            {/* The particular solution for this serving temperature */}
            <polyline
                points={curve.join(" ")}
                fill="none"
                stroke={ACCENT}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={dimUnless("none")}
                style={EASE}
            />

            {/* Where it becomes safe to eat */}
            <line
                x1={timeX(ready)}
                y1={tempY(EAT_TEMP)}
                x2={timeX(ready)}
                y2={tempY(ROOM_TEMP)}
                stroke={INK_QUIET}
                strokeWidth="1.5"
                strokeDasharray="4 5"
                opacity={dimUnless("none")}
            />
            <circle cx={timeX(ready)} cy={tempY(EAT_TEMP)} r="5" fill={INK} opacity={dimUnless("none")} />

            {/* The starting temperature, shared with the thermometer beside it */}
            <g opacity={dimUnless("start")} style={EASE} {...hoverProps("start")}>
                {startActive && <circle cx={timeX(0)} cy={tempY(start)} r="14" fill={ACCENT} opacity="0.28" />}
                <circle cx={timeX(0)} cy={tempY(start)} r={startActive ? 8 : 6} fill={ACCENT} style={EASE} />
            </g>
        </svg>
    );
}

function NoodleCupFigure() {
    const setVar = useSetVar();
    return (
        <Figure
            id="noodle-cup"
            onReset={() => {
                setVar("noodleStartTemp", DEFAULT_START);
                setVar("noodleHighlight", "");
            }}
            caption="Drag the teal level in the thermometer to choose how hot the noodles are served."
        >
            <NoodleCupDrawing />
            <InteractionHintSequence
                hintKey="noodle-thermometer-drag"
                steps={[
                    {
                        gesture: "drag-vertical",
                        label: "Drag the teal level up and down",
                        position: { x: "73%", y: "22%" },
                        dragPath: {
                            type: "line",
                            startOffset: { x: 0, y: -20 },
                            endOffset: { x: 0, y: 24 },
                        },
                    },
                ]}
            />
        </Figure>
    );
}

function NoodleGraphFigure() {
    return (
        <Figure
            id="noodle-graph"
            caption="The same temperatures, now plotted against time. Both pictures share one scale, so the thermometer level and the curve's left-hand end always sit at the same height."
        >
            <NoodleGraphDrawing />
        </Figure>
    );
}

function NoodleSolutionFormula() {
    const start = useVar<number>("noodleStartTemp", DEFAULT_START);
    const gap = (start - ROOM_TEMP).toFixed(0);
    // The serving temperature is draggable here too, and hovering either 20
    // lights the room temperature line in both figures.
    return (
        <FormulaBlock
            latex={`\\clr{soln}{T} = \\highlight{roomTemp}{20} + \\underbrace{(\\scrub{noodleStartTemp} - \\highlight{roomTemp}{20})}_{\\clr{constant}{A\\,=\\,${gap}}}\\,e^{-0.15\\,t}`}
            colorMap={{ soln: ACCENT, constant: CONSTANT }}
            variables={scrubVarsFromDefinitions(["noodleStartTemp"])}
            linkedHighlights={{
                roomTemp: {
                    varName: "noodleHighlight",
                    color: PARTNER,
                    bgColor: "rgba(142, 144, 245, 0.2)",
                },
            }}
        />
    );
}

export const backToTheNoodlesBlocks: ReactElement[] = [
    <StackLayout key="layout-noodles-heading" maxWidth="xl">
        <Block id="noodles-heading" padding="md">
            <EditableH2 id="h2-noodles-heading" blockId="noodles-heading">
                Back to the Noodles
            </EditableH2>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-noodles-setup" maxWidth="xl">
        <Block id="noodles-setup" padding="sm">
            <EditableParagraph id="para-noodles-setup" blockId="noodles-setup">
                Separating the cooling equation and integrating both sides gives{" "}
                <InlineFormula
                    latex="\clr{soln}{T} = \clr{room}{20} + \clr{constant}{A}\,e^{-0.15t}"
                    colorMap={{ soln: "#62D0AD", room: "#8E90F5", constant: "#F8A0CD" }}
                />, one
                formula with a single gap in it. Drag the teal level
                in the thermometer to serve the noodles at{" "}
                <InlineScrubbleNumber
                    varName="noodleStartTemp"
                    {...numberPropsFromDefinition(getVariableInfo('noodleStartTemp'))}
                    formatValue={(v) => `${v.toFixed(0)} °C`}
                />{" "}
                and watch the curve beside it find the moment dinner is safe to eat.
            </EditableParagraph>
        </Block>
    </StackLayout>,

    <SplitLayout key="layout-noodles-pair" ratio="1:1" gap="lg" align="start">
        <Block id="noodles-cup-figure" padding="sm" hasVisualization>
            <NoodleCupFigure />
        </Block>
        <Block id="noodles-graph-figure" padding="sm" hasVisualization>
            <NoodleGraphFigure />
        </Block>
    </SplitLayout>,

    <StackLayout key="layout-noodles-formula" maxWidth="xl">
        <Block id="noodles-formula" padding="lg" hasVisualization>
            <NoodleSolutionFormula />
        </Block>
    </StackLayout>,

    <StackLayout key="layout-noodles-reflection" maxWidth="xl">
        <Block id="noodles-reflection" padding="sm">
            <EditableParagraph id="para-noodles-reflection" blockId="noodles-reflection">
                A is nothing more than the gap you started with, so the{" "}
                <InlineLinkedHighlight
                    id="link-noodles-start"
                    varName="noodleHighlight"
                    highlightId="start"
                    {...linkedHighlightPropsFromDefinition(getVariableInfo('noodleStartTemp'))}
                >
                    serving temperature
                </InlineLinkedHighlight>{" "}
                alone decides which curve you get. Hotter cups start higher and take longer,
                yet every one of them flattens onto the same{" "}
                <InlineLinkedHighlight
                    id="link-noodles-room"
                    varName="noodleHighlight"
                    highlightId="roomTemp"
                    {...linkedHighlightPropsFromDefinition(getVariableInfo('noodleHighlight'))}
                >
                    room temperature line
                </InlineLinkedHighlight>.
            </EditableParagraph>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-noodles-question-constant" maxWidth="xl">
        <Block id="noodles-question-constant" padding="md">
            <EditableParagraph id="para-noodles-question-constant" blockId="noodles-question-constant">
                The canteen serves a cooler cup, at 75 °C. Putting t = 0 into{" "}
                <InlineFormula
                    latex="\clr{soln}{T} = \clr{room}{20} + \clr{constant}{A}\,e^{-0.15t}"
                    colorMap={{ soln: "#62D0AD", room: "#8E90F5", constant: "#F8A0CD" }}
                /> gives
                A ={" "}
                <InlineFeedback
                    varName="answerNoodleA"
                    correctValue="55"
                    position="terminal"
                    successMessage="— exactly, the gap between the cup and the room at the moment it was served"
                    failureMessage="— not yet."
                    hint="at t = 0 the exponential is 1, so 75 = 20 + A"
                    reviewBlockId="noodles-formula"
                    reviewLabel="Look at the formula again"
                >
                    <InlineClozeInput
                        varName="answerNoodleA"
                        correctAnswer={["55"]}
                        {...clozePropsFromDefinition(getVariableInfo('answerNoodleA'))}
                    />
                </InlineFeedback>.
            </EditableParagraph>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-noodles-question-value" maxWidth="xl">
        <Block id="noodles-question-value" padding="md">
            <EditableParagraph id="para-noodles-question-value" blockId="noodles-question-value">
                That same{" "}
                <InlineTrigger id="trigger-noodles-serve-seventy-five" varName="noodleStartTemp" value={75}>
                    75 °C cup
                </InlineTrigger>{" "}
                is forgotten for ten minutes. By then it is nearest{" "}
                <InlineFeedback
                    varName="answerNoodleTemp10"
                    correctValue="32 °C"
                    position="terminal"
                    successMessage="— right, most of the 55 degree gap has already gone"
                    failureMessage="— not that one."
                    hint="the curve falls steeply first and then crawls along the room line"
                    visualizationHint={{
                        blockId: "noodles-cup-figure",
                        hintKey: "noodle-feedback-hint",
                        label: "Discover it yourself",
                        resetVars: { noodleStartTemp: 88, noodleHighlight: "" },
                        steps: [
                            {
                                gesture: "drag-vertical",
                                label: "Drag the thermometer down to 75 °C",
                                position: { x: "73%", y: "22%" },
                                completionVar: "noodleStartTemp",
                                completionValue: 75,
                                completionTolerance: 2,
                            },
                        ],
                    }}
                >
                    <InlineClozeChoice
                        varName="answerNoodleTemp10"
                        correctAnswer="32 °C"
                        options={["32 °C", "45 °C", "57 °C"]}
                        {...choicePropsFromDefinition(getVariableInfo('answerNoodleTemp10'))}
                    />
                </InlineFeedback>.
            </EditableParagraph>
        </Block>
    </StackLayout>,
];
