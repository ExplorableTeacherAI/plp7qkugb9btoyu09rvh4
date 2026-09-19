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
    InlineLinkedHighlight,
    InlineClozeInput,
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
    clozePropsFromDefinition,
    choicePropsFromDefinition,
    linkedHighlightPropsFromDefinition,
    spotColorPropsFromDefinition,
} from "../variables";

// ── Domain model: y^2 = x^2 + 2C, so every start (0, y0) gives k = y0^2 ──────

const DEFAULT_START_Y = 3;
const MIN_START_Y = 1;
const MAX_START_Y = 6;
const FAMILY_STARTS = [1, 2, 3, 4, 5, 6];

// ── View constants ───────────────────────────────────────────────────────────

const VIEW_W = 560;
const VIEW_H = 340;
const PAD_LEFT = 48;
const PAD_RIGHT = 28;
const PAD_TOP = 52;
const PAD_BOTTOM = 46;
const PLOT_W = VIEW_W - PAD_LEFT - PAD_RIGHT; // 484
const PLOT_H = VIEW_H - PAD_TOP - PAD_BOTTOM; // 242
const X_MAX = 6;
const Y_MAX = 7;

const INK = "#334155";
const INK_STRUCTURE = "#64748B";
const INK_QUIET = "#CBD5E1";
const ACCENT = "#62D0AD"; // the solution curve that fits the chosen start
const CONSTANT = "#F8A0CD"; // the constant of integration and the family it generates
const NO_CONSTANT = "#8E90F5"; // the answer left over when the constant is dropped

const xOf = (x: number) => PAD_LEFT + (x / X_MAX) * PLOT_W;
const yOf = (y: number) => PAD_TOP + ((Y_MAX - y) / Y_MAX) * PLOT_H;

function familyPath(startY: number): string {
    const points: string[] = [];
    for (let x = 0; x <= X_MAX + 0.001; x += 0.1) {
        const y = Math.sqrt(x * x + startY * startY);
        if (y > Y_MAX) break;
        points.push(`${xOf(x).toFixed(2)},${yOf(y).toFixed(2)}`);
    }
    return points.join(" ");
}

function MissingConstantDrawing() {
    const setVar = useSetVar();
    const startY = useVar<number>("familyStartY", DEFAULT_START_Y);
    const highlight = useVar<string>("familyHighlight", "");

    const [dragging, setDragging] = useState(false);
    const [hovered, setHovered] = useState(false);
    const svgRef = useRef<SVGSVGElement>(null);

    const handleScale = useSpring(dragging || hovered ? 1.15 : 1, {
        stiffness: 400,
        damping: 26,
    });

    const dimUnless = (id: string) => (highlight && highlight !== id ? 0.38 : 1);
    const noConstantActive = highlight === "noConstant";
    const familyActive = highlight === "family";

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
        const y = Y_MAX - ((point.y - PAD_TOP) / PLOT_H) * Y_MAX;
        setVar("familyStartY", Math.round(clamp(y, MIN_START_Y, MAX_START_Y)));
    };

    const constant = (startY * startY) / 2;
    const ease = { transition: "opacity 150ms ease-out, stroke-width 150ms ease-out" };

    return (
        <svg
            ref={svgRef}
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className="block w-full"
            role="img"
            aria-label="A family of solution curves with a draggable starting point on the y axis"
        >
            <defs>
                <filter id="missing-c-shadow" x="-50%" y="-50%" width="200%" height="200%">
                    <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodColor="#0F172A" floodOpacity="0.25" />
                </filter>
            </defs>

            <g fontSize="12" style={{ fontVariantNumeric: "tabular-nums" }}>
                <text x={PAD_LEFT} y="26" fill={INK} opacity={dimUnless("none")} style={ease}>
                    <tspan fill={ACCENT}>y²</tspan> = x² + <tspan fill={CONSTANT}>2C</tspan>
                </text>
                <text x={VIEW_W - PAD_RIGHT} y="26" fill={ACCENT} textAnchor="end">
                    {`start (0, ${startY.toFixed(0)}) → `}
                    <tspan fill={CONSTANT}>{`C = ${constant.toFixed(1)}`}</tspan>
                    {` → y² = x² + `}
                    <tspan fill={CONSTANT}>{(startY * startY).toFixed(0)}</tspan>
                </text>
            </g>

            {/* Axes and grid */}
            <g opacity={dimUnless("none")} style={ease}>
                <line x1={PAD_LEFT} y1={PAD_TOP} x2={PAD_LEFT} y2={yOf(0)} stroke={INK_QUIET} strokeWidth="1.5" />
                <line x1={PAD_LEFT} y1={yOf(0)} x2={xOf(X_MAX)} y2={yOf(0)} stroke={INK_QUIET} strokeWidth="1.5" />
                {[1, 2, 3, 4, 5, 6].map((x) => (
                    <text
                        key={`x-${x}`}
                        x={xOf(x)}
                        y={yOf(0) + 20}
                        fill={INK_STRUCTURE}
                        fontSize="12"
                        textAnchor={x === X_MAX ? "end" : "middle"}
                        style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                        {x}
                    </text>
                ))}
                {[2, 4, 6].map((y) => (
                    <text
                        key={`y-${y}`}
                        x={PAD_LEFT - 10}
                        y={yOf(y) + 4}
                        fill={INK_STRUCTURE}
                        fontSize="12"
                        textAnchor="end"
                        style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                        {y}
                    </text>
                ))}
            </g>

            {/* The family: one curve for every possible constant */}
            <g
                opacity={dimUnless("family")}
                style={ease}
                onPointerEnter={() => setVar("familyHighlight", "family")}
                onPointerLeave={() => setVar("familyHighlight", "")}
            >
                {familyActive &&
                    FAMILY_STARTS.map((start) => (
                        <polyline
                            key={`halo-${start}`}
                            points={familyPath(start)}
                            fill="none"
                            stroke={CONSTANT}
                            strokeWidth="8"
                            opacity="0.28"
                            strokeLinecap="round"
                        />
                    ))}
                {FAMILY_STARTS.map((start) => (
                    <polyline
                        key={`family-${start}`}
                        points={familyPath(start)}
                        fill="none"
                        stroke={CONSTANT}
                        strokeWidth={familyActive ? 3 : 2}
                        strokeLinecap="round"
                        style={ease}
                    />
                ))}
            </g>

            {/* The answer you get if the constant is dropped: y = x, through the origin */}
            <g
                opacity={dimUnless("noConstant")}
                style={ease}
                onPointerEnter={() => setVar("familyHighlight", "noConstant")}
                onPointerLeave={() => setVar("familyHighlight", "")}
            >
                {noConstantActive && (
                    <line
                        x1={xOf(0)}
                        y1={yOf(0)}
                        x2={xOf(6)}
                        y2={yOf(6)}
                        stroke={NO_CONSTANT}
                        strokeWidth="9"
                        opacity="0.28"
                        strokeLinecap="round"
                    />
                )}
                <line
                    x1={xOf(0)}
                    y1={yOf(0)}
                    x2={xOf(6)}
                    y2={yOf(6)}
                    stroke={NO_CONSTANT}
                    strokeWidth={noConstantActive ? 3.5 : 2}
                    strokeDasharray="7 6"
                    strokeLinecap="round"
                    style={ease}
                />
                <text x={xOf(5.6)} y={yOf(5.6) - 10} fill={NO_CONSTANT} fontSize="12" textAnchor="end">
                    no constant: y = x
                </text>
            </g>

            {/* The curve that actually fits the chosen start */}
            <polyline
                points={familyPath(startY)}
                fill="none"
                stroke={ACCENT}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={dimUnless("none")}
                style={ease}
            />

            <g transform={`translate(${xOf(0)} ${yOf(startY)}) scale(${handleScale})`}>
                <circle r="9" fill={ACCENT} filter="url(#missing-c-shadow)" />
            </g>
            <circle
                cx={xOf(0)}
                cy={yOf(startY)}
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

function MissingConstantFigure() {
    const setVar = useSetVar();
    return (
        <Figure
            id="missing-constant-family"
            onReset={() => {
                setVar("familyStartY", DEFAULT_START_Y);
                setVar("familyHighlight", "");
            }}
            caption="Drag the teal point up and down the y axis. The teal curve is the one member of the family that fits that start; the dashed line is the answer left over when the constant is dropped."
        >
            <MissingConstantDrawing />
            <InteractionHintSequence
                hintKey="missing-constant-drag"
                steps={[
                    {
                        gesture: "drag-vertical",
                        label: "Drag the teal start point up the axis",
                        position: { x: "10%", y: "56%" },
                        dragPath: {
                            type: "line",
                            startOffset: { x: 0, y: 22 },
                            endOffset: { x: 0, y: -22 },
                        },
                    },
                ]}
            />
        </Figure>
    );
}

export const theMissingCBlocks: ReactElement[] = [
    <StackLayout key="layout-missing-heading" maxWidth="xl">
        <Block id="missing-heading" padding="md">
            <EditableH2 id="h2-missing-heading" blockId="missing-heading">
                The Missing C
            </EditableH2>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-missing-setup" maxWidth="xl">
        <Block id="missing-setup" padding="sm">
            <EditableParagraph id="para-missing-setup" blockId="missing-setup">
                Two students solve{" "}
                <InlineFormula
                    latex="\clr{rate}{\frac{dy}{dx}} = \frac{x}{\clr{soln}{y}}"
                    colorMap={{ rate: "#F7B23B", soln: "#62D0AD" }}
                />; one
                keeps the constant, the other drops it. Before touching anything, decide
                whether the forgetful one's curve could ever pass through{" "}
                <InlineTrigger id="trigger-missing-start-five" varName="familyStartY" value={5}>
                    (0, 5)
                </InlineTrigger>
                . Then drag
                the teal start point up the axis and see for yourself.
            </EditableParagraph>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-missing-figure" maxWidth="xl">
        <Block id="missing-figure" padding="sm" hasVisualization>
            <MissingConstantFigure />
        </Block>
    </StackLayout>,

    <StackLayout key="layout-missing-reflection" maxWidth="xl">
        <Block id="missing-reflection" padding="sm">
            <EditableParagraph id="para-missing-reflection" blockId="missing-reflection">
                The{" "}
                <InlineLinkedHighlight
                    id="link-missing-no-constant"
                    varName="familyHighlight"
                    highlightId="noConstant"
                    {...linkedHighlightPropsFromDefinition(getVariableInfo('familyHighlight'))}
                >
                    answer with no constant
                </InlineLinkedHighlight>{" "}
                is stuck through the origin and never budges. Move the start to{" "}
                <InlineScrubbleNumber
                    varName="familyStartY"
                    {...numberPropsFromDefinition(getVariableInfo('familyStartY'))}
                    formatValue={(v) => `y = ${v.toFixed(0)}`}
                />{" "}
                and a different member of the{" "}
                <InlineLinkedHighlight
                    id="link-missing-family"
                    varName="familyHighlight"
                    highlightId="family"
                    {...linkedHighlightPropsFromDefinition(getVariableInfo('integrationConstant'))}
                >
                    whole family
                </InlineLinkedHighlight>{" "}
                slides underneath it.{" "}
                <InlineSpotColor
                    id="spot-missing-constant"
                    varName="integrationConstant"
                    {...spotColorPropsFromDefinition(getVariableInfo('integrationConstant'))}
                >
                    C
                </InlineSpotColor>{" "}
                is what lets one equation fit every possible beginning.
            </EditableParagraph>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-missing-question-count" maxWidth="xl">
        <Block id="missing-question-count" padding="md">
            <EditableParagraph id="para-missing-question-count" blockId="missing-question-count">
                So if you integrate and leave the constant out, the number of different
                curves you can ever land on is{" "}
                <InlineFeedback
                    varName="answerMissingCCount"
                    correctValue="exactly one"
                    position="terminal"
                    successMessage="— right, and it is almost never the one your starting point asked for"
                    failureMessage="— have another look."
                    hint="watch the dashed line while you move the start point"
                    visualizationHint={{
                        blockId: "missing-figure",
                        hintKey: "missing-constant-feedback-hint",
                        label: "Discover it yourself",
                        resetVars: { familyStartY: 3, familyHighlight: "" },
                        steps: [
                            {
                                gesture: "drag-vertical",
                                label: "Drag the teal start up to 5 — the dashed line does not follow",
                                position: { x: "10%", y: "56%" },
                                completionVar: "familyStartY",
                                completionValue: 5,
                                completionTolerance: 0.4,
                            },
                            {
                                gesture: "drag-vertical",
                                label: "Now pull it down to 2 — still the same dashed line",
                                position: { x: "10%", y: "30%" },
                                completionVar: "familyStartY",
                                completionValue: 2,
                                completionTolerance: 0.4,
                            },
                        ],
                    }}
                >
                    <InlineClozeChoice
                        varName="answerMissingCCount"
                        correctAnswer="exactly one"
                        options={["exactly one", "one for every starting point", "none at all"]}
                        {...choicePropsFromDefinition(getVariableInfo('answerMissingCCount'))}
                    />
                </InlineFeedback>.
            </EditableParagraph>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-missing-question-value" maxWidth="xl">
        <Block id="missing-question-value" padding="md">
            <EditableParagraph id="para-missing-question-value" blockId="missing-question-value">
                Keep the constant instead, and the curve that really does pass through
                (0, 5) is{" "}
                <InlineFormula
                    latex="\clr{soln}{y^2} = x^2 +"
                    colorMap={{ soln: "#62D0AD" }}
                />{" "}
                <InlineFeedback
                    varName="answerFamilyK"
                    correctValue="25"
                    position="terminal"
                    successMessage="— yes, because C is 12.5 here and 2C is what lands beside x²"
                    failureMessage="— close."
                    hint="the number added to x² is always the square of the starting height"
                    reviewBlockId="missing-figure"
                    reviewLabel="Try it on the figure"
                >
                    <InlineClozeInput
                        varName="answerFamilyK"
                        correctAnswer={["25"]}
                        {...clozePropsFromDefinition(getVariableInfo('answerFamilyK'))}
                    />
                </InlineFeedback>.
            </EditableParagraph>
        </Block>
    </StackLayout>,
];
