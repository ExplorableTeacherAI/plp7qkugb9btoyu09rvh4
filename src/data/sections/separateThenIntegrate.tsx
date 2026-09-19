import React, { useRef, useState, type ReactElement } from "react";
import { StackLayout, StepLayout, Step } from "@/components/layouts";
import { Block } from "@/components/templates";
import {
    EditableH2,
    EditableParagraph,
    InlineFormula,
    InlineScrubbleNumber,
    InlineSpotColor,
    InlineTooltip,
    InlineClozeInput,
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
    spotColorPropsFromDefinition,
} from "../variables";

// ── Domain model: dy/dx = x / y, particular solution through (0, 3) ──────────

const CURVE_CONSTANT = 9; // y^2 = x^2 + 9
const solutionY = (x: number) => Math.sqrt(x * x + CURVE_CONSTANT);
const DEFAULT_X = 1.2;
const MIN_X = 0.2;
const MAX_X = 4;

// ── View constants ───────────────────────────────────────────────────────────

const VIEW_W = 560;
const VIEW_H = 340;
const PAD_LEFT = 48;
const PAD_RIGHT = 28;
const PAD_TOP = 54;
const PAD_BOTTOM = 46;
const PLOT_W = VIEW_W - PAD_LEFT - PAD_RIGHT; // 484
const PLOT_H = VIEW_H - PAD_TOP - PAD_BOTTOM; // 240
const X_MAX = 5;
const Y_MAX = 7;

const INK = "#334155";
const INK_STRUCTURE = "#64748B";
const INK_QUIET = "#CBD5E1";
const ACCENT = "#62D0AD"; // the solution curve y and the draggable point on it
const RATE = "#F7B23B"; // the slope dy/dx: tangent, rise and the x ÷ y reading
const CONSTANT = "#F8A0CD"; // the constant of integration

const xOf = (x: number) => PAD_LEFT + (x / X_MAX) * PLOT_W;
const yOf = (y: number) => PAD_TOP + ((Y_MAX - y) / Y_MAX) * PLOT_H;

function curvePath(): string {
    const points: string[] = [];
    for (let x = 0; x <= X_MAX + 0.001; x += 0.1) {
        points.push(`${xOf(x).toFixed(2)},${yOf(solutionY(x)).toFixed(2)}`);
    }
    return points.join(" ");
}

function SlopeCheckDrawing() {
    const setVar = useSetVar();
    const pointX = useVar<number>("slopeCheckX", DEFAULT_X);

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
        const x = ((point.x - PAD_LEFT) / PLOT_W) * X_MAX;
        setVar("slopeCheckX", Math.round(clamp(x, MIN_X, MAX_X) * 10) / 10);
    };

    const pointY = solutionY(pointX);
    const slope = pointX / pointY;
    const px = xOf(pointX);
    const py = yOf(pointY);

    // Tangent segment, drawn in model units so it stays honest at every position.
    const half = 1.1;
    const tangentFrom = Math.max(0, pointX - half);
    const tangentTo = Math.min(X_MAX, pointX + half);
    const tangentStart = {
        x: xOf(tangentFrom),
        y: yOf(pointY - (pointX - tangentFrom) * slope),
    };
    const tangentEnd = {
        x: xOf(tangentTo),
        y: yOf(pointY + (tangentTo - pointX) * slope),
    };

    return (
        <svg
            ref={svgRef}
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className="block w-full"
            role="img"
            aria-label="The curve y equals the square root of x squared plus nine, with a point sliding along it"
        >
            <defs>
                <filter id="slope-check-shadow" x="-50%" y="-50%" width="200%" height="200%">
                    <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodColor="#0F172A" floodOpacity="0.25" />
                </filter>
            </defs>

            <g fontSize="12" style={{ fontVariantNumeric: "tabular-nums" }}>
                <text x={PAD_LEFT} y="28" fill={INK} fontSize="17">
                    solution: <tspan fill={ACCENT}>y</tspan> = √(x² + <tspan fill={CONSTANT}>9</tspan>)
                </text>
                <text x={VIEW_W - PAD_RIGHT} y="48" fill={RATE} textAnchor="end">
                    {`x ÷ y = ${pointX.toFixed(1)} ÷ ${pointY.toFixed(2)} = ${slope.toFixed(2)} = slope here`}
                </text>
            </g>

            {/* Axes */}
            <line x1={PAD_LEFT} y1={PAD_TOP} x2={PAD_LEFT} y2={yOf(0)} stroke={INK_QUIET} strokeWidth="1.5" />
            <line x1={PAD_LEFT} y1={yOf(0)} x2={xOf(X_MAX)} y2={yOf(0)} stroke={INK_QUIET} strokeWidth="1.5" />
            {[1, 2, 3, 4, 5].map((x) => (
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
                <g key={`y-${y}`}>
                    <line x1={PAD_LEFT} y1={yOf(y)} x2={xOf(X_MAX)} y2={yOf(y)} stroke={INK_QUIET} strokeWidth="1.5" />
                    <text
                        x={PAD_LEFT - 10}
                        y={yOf(y) + 4}
                        fill={INK_STRUCTURE}
                        fontSize="12"
                        textAnchor="end"
                        style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                        {y}
                    </text>
                </g>
            ))}
            <text x={PAD_LEFT - 10} y={PAD_TOP - 12} fill={INK_STRUCTURE} fontSize="12" textAnchor="end">
                y
            </text>
            <text x={xOf(X_MAX)} y={VIEW_H - 10} fill={INK_STRUCTURE} fontSize="12" textAnchor="end">
                x
            </text>

            {/* The solution curve */}
            <polyline
                points={curvePath()}
                fill="none"
                stroke={ACCENT}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            {/* The starting condition the curve was pinned to */}
            <circle cx={xOf(0)} cy={yOf(3)} r="4.5" fill={INK_STRUCTURE} />
            <text x={xOf(0) + 10} y={yOf(3) - 8} fill={INK_STRUCTURE} fontSize="12">
                (0, 3)
            </text>

            {/* Rise over run — the slope made countable */}
            <line
                x1={px}
                y1={py}
                x2={xOf(pointX + 1)}
                y2={py}
                stroke={INK_QUIET}
                strokeWidth="1.5"
                strokeDasharray="4 4"
            />
            <line
                x1={xOf(pointX + 1)}
                y1={py}
                x2={xOf(pointX + 1)}
                y2={yOf(pointY + slope)}
                stroke={RATE}
                strokeWidth="1.5"
                strokeDasharray="4 4"
            />
            <text
                x={(px + xOf(pointX + 1)) / 2}
                y={py + 16}
                fill={INK_STRUCTURE}
                fontSize="12"
                textAnchor="middle"
            >
                across 1
            </text>
            <text
                x={xOf(pointX + 1) - 8}
                y={(py + yOf(pointY + slope)) / 2 + 4}
                fill={RATE}
                fontSize="12"
                textAnchor="end"
                style={{ fontVariantNumeric: "tabular-nums" }}
            >
                {`up ${slope.toFixed(2)}`}
            </text>

            {/* The tangent: the steepness the equation insists on */}
            <line
                x1={tangentStart.x}
                y1={tangentStart.y}
                x2={tangentEnd.x}
                y2={tangentEnd.y}
                stroke={RATE}
                strokeWidth="3.5"
                strokeLinecap="round"
            />

            <g transform={`translate(${px} ${py}) scale(${handleScale})`}>
                <circle r="9" fill={ACCENT} filter="url(#slope-check-shadow)" />
            </g>
            <circle
                cx={px}
                cy={py}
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

function SlopeCheckFigure() {
    const setVar = useSetVar();
    return (
        <Figure
            id="separate-slope-check"
            onReset={() => setVar("slopeCheckX", DEFAULT_X)}
            caption="Drag the teal point along the curve. The dashed step shows how steep the curve is there, and the reading above shows what x ÷ y demands. They agree everywhere."
        >
            <SlopeCheckDrawing />
            <InteractionHintSequence
                hintKey="separate-slope-check-drag"
                steps={[
                    {
                        gesture: "drag-horizontal",
                        label: "Drag the teal point along the curve",
                        position: { x: "29%", y: "54%" },
                        dragPath: {
                            type: "line",
                            startOffset: { x: -28, y: 6 },
                            endOffset: { x: 32, y: -10 },
                        },
                    },
                ]}
            />
        </Figure>
    );
}

export const separateThenIntegrateBlocks: ReactElement[] = [
    <StackLayout key="layout-separate-heading" maxWidth="xl">
        <Block id="separate-heading" padding="md">
            <EditableH2 id="h2-separate-heading" blockId="separate-heading">
                Separate, Then Integrate
            </EditableH2>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-separate-setup" maxWidth="xl">
        <Block id="separate-setup" padding="sm">
            <EditableParagraph id="para-separate-setup" blockId="separate-setup">
                Following arrows one at a time is slow work. There is a shortcut whenever
                every y can be pushed to one side and every x to the other, and{" "}
                <InlineFormula
                    latex="\clr{rate}{\frac{dy}{dx}} = \frac{x}{\clr{soln}{y}}"
                    colorMap={{ rate: "#F7B23B", soln: "#62D0AD" }}
                /> can.
                Three moves are all it takes.
            </EditableParagraph>
        </Block>
    </StackLayout>,

    <StepLayout key="layout-separate-steps" varName="separateStep" showProgress={false}>
        <Step completionVarName="stepSeparateRight" autoAdvance>
            <Block id="separate-step-move" padding="sm">
                <EditableParagraph id="para-separate-step-move" blockId="separate-step-move">
                    Multiply both sides by y, then by dx. The left side becomes y dy, and
                    the whole right side is now{" "}
                    <InlineClozeInput
                        varName="stepSeparateRight"
                        correctAnswer={["x", "x dx", "xdx"]}
                        {...clozePropsFromDefinition(getVariableInfo('stepSeparateRight'))}
                    />
                    {" "}dx.
                </EditableParagraph>
            </Block>
        </Step>

        <Step>
            <Block id="separate-step-integrate" padding="sm">
                <EditableParagraph id="para-separate-step-integrate" blockId="separate-step-integrate">
                    Now integrate each side on its own.{" "}
                    <InlineTooltip
                        id="tooltip-separate-one-constant"
                        tooltip="Each integral produces its own constant, but the two can be collected into a single C written on one side."
                        color="#2563EB"
                        bgColor="rgba(37, 99, 235, 0.12)"
                    >
                        One constant
                    </InlineTooltip>{" "}
                    on the right covers both sides.
                </EditableParagraph>
            </Block>
        </Step>

        <Step completionVarName="stepConstantValue" autoAdvance>
            <Block id="separate-step-formula" padding="lg">
                <FormulaBlock
                    latex="\int \clr{soln}{y\,dy} = \int x\,dx \quad \Rightarrow \quad \frac{\clr{soln}{y^2}}{2} = \frac{x^2}{2} + \clr{constant}{C}"
                    colorMap={{ soln: "#62D0AD", constant: "#F8A0CD" }}
                />
            </Block>
            <Block id="separate-step-constant" padding="sm">
                <EditableParagraph id="para-separate-step-constant" blockId="separate-step-constant">
                    This particular curve is known to pass through the point (0, 3). Put
                    those two numbers in, and C must be{" "}
                    <InlineClozeInput
                        varName="stepConstantValue"
                        correctAnswer={["4.5", "9/2", "4,5"]}
                        {...clozePropsFromDefinition(getVariableInfo('stepConstantValue'))}
                    />.
                </EditableParagraph>
            </Block>
        </Step>

        <Step>
            <Block id="separate-step-answer" padding="lg">
                <FormulaBlock
                    latex="\clr{soln}{y^2} = x^2 + \clr{constant}{9} \quad \Rightarrow \quad \clr{soln}{y} = \sqrt{x^2 + \clr{constant}{9}}"
                    colorMap={{ soln: "#62D0AD", constant: "#F8A0CD" }}
                />
            </Block>
        </Step>
    </StepLayout>,

    <StackLayout key="layout-separate-figure" maxWidth="xl">
        <Block id="separate-figure" padding="sm" hasVisualization>
            <SlopeCheckFigure />
        </Block>
    </StackLayout>,

    <StackLayout key="layout-separate-reflection" maxWidth="xl">
        <Block id="separate-reflection" padding="sm">
            <EditableParagraph id="para-separate-reflection" blockId="separate-reflection">
                That curve is not just algebra that came out right. Drag the teal point to{" "}
                <InlineScrubbleNumber
                    varName="slopeCheckX"
                    {...numberPropsFromDefinition(getVariableInfo('slopeCheckX'))}
                    formatValue={(v) => `x = ${v.toFixed(1)}`}
                />{" "}
                and compare the dashed step with the reading above: the{" "}
                <InlineSpotColor
                    id="spot-separate-steepness"
                    varName="rateOfChange"
                    {...spotColorPropsFromDefinition(getVariableInfo('rateOfChange'))}
                >
                    steepness
                </InlineSpotColor>{" "}
                of the curve is exactly x divided by y, wherever you stand on it.
            </EditableParagraph>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-separate-question" maxWidth="xl">
        <Block id="separate-question" padding="md">
            <EditableParagraph id="para-separate-question" blockId="separate-question">
                A classmate solves the same equation, but her curve goes through (0, 4)
                instead. For her, C works out to be{" "}
                <InlineFeedback
                    varName="answerSeparateC"
                    correctValue="8"
                    position="terminal"
                    successMessage="— exactly, so her curve is y² = x² + 16"
                    failureMessage="— not quite."
                    hint="put x = 0 and y = 4 into y²/2 = x²/2 + C, and remember 4² is 16"
                    reviewBlockId="separate-step-formula"
                    reviewLabel="Look at the integrated line again"
                >
                    <InlineClozeInput
                        varName="answerSeparateC"
                        correctAnswer={["8"]}
                        {...clozePropsFromDefinition(getVariableInfo('answerSeparateC'))}
                    />
                </InlineFeedback>.
            </EditableParagraph>
        </Block>
    </StackLayout>,
];
