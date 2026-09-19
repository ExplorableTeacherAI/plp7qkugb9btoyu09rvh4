import { type ReactElement } from "react";
import { StackLayout } from "@/components/layouts";
import { Block } from "@/components/templates";
import {
    EditableH2,
    EditableParagraph,
    InlineSpotColor,
    InlineTooltip,
} from "@/components/atoms";
import { getVariableInfo, spotColorPropsFromDefinition } from "../variables";

export const wrappingUpBlocks: ReactElement[] = [
    <StackLayout key="layout-wrapup-heading" maxWidth="xl">
        <Block id="wrapup-heading" padding="md">
            <EditableH2 id="h2-wrapup-heading" blockId="wrapup-heading">
                Wrapping Up
            </EditableH2>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-wrapup-summary" maxWidth="xl">
        <Block id="wrapup-summary" padding="sm">
            <EditableParagraph id="para-wrapup-summary" blockId="wrapup-summary">
                A differential equation never hands you the answer. It hands you a rule
                about change, and three moves turn that rule into a curve: split the
                letters apart, integrate both sides, keep the constant. The field of little{" "}
                <InlineSpotColor
                    id="spot-wrapup-strokes"
                    varName="rateOfChange"
                    {...spotColorPropsFromDefinition(getVariableInfo('rateOfChange'))}
                >
                    strokes
                </InlineSpotColor>{" "}
                you followed at the start was that whole family of curves all along.
            </EditableParagraph>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-wrapup-next" maxWidth="xl">
        <Block id="wrapup-next" padding="sm">
            <EditableParagraph id="para-wrapup-next" blockId="wrapup-next">
                The{" "}
                <InlineSpotColor
                    id="spot-wrapup-constant"
                    varName="integrationConstant"
                    {...spotColorPropsFromDefinition(getVariableInfo('integrationConstant'))}
                >
                    constant
                </InlineSpotColor>{" "}
                is the part worth carrying away. It is what lets a single
                equation describe every cup in the canteen, and your one starting
                measurement is what picks yours out of the crowd. Next come the equations
                where the letters refuse to separate, and a new tool, the{" "}
                <InlineTooltip
                    id="tooltip-wrapup-integrating-factor"
                    tooltip="A multiplier chosen so that one side of the equation becomes the derivative of a product, which can then be integrated in one step."
                    color="#2563EB"
                    bgColor="rgba(37, 99, 235, 0.12)"
                >
                    integrating factor
                </InlineTooltip>
                , arrives to prise them apart.
            </EditableParagraph>
        </Block>
    </StackLayout>,
];
