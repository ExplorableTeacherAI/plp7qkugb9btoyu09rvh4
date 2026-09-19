import { type ReactElement } from "react";
import { StackLayout } from "@/components/layouts";
import { Block } from "@/components/templates";
import {
    EditableH1,
    EditableParagraph,
    InlineSpotColor,
    InlineTooltip,
} from "@/components/atoms";
import { FormulaBlock } from "@/components/molecules";
import { getVariableInfo, spotColorPropsFromDefinition } from "../variables";

export const differentialEquationsIntroBlocks: ReactElement[] = [
    <StackLayout key="layout-intro-title" maxWidth="xl">
        <Block id="intro-title" padding="md">
            <EditableH1 id="h1-intro-title" blockId="intro-title">
                Differential Equations
            </EditableH1>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-intro-hook" maxWidth="xl">
        <Block id="intro-hook" padding="sm">
            <EditableParagraph id="para-intro-hook" blockId="intro-hook">
                A cup of instant noodles cools fastest in the first minute. Ten minutes
                later it barely changes at all. Nobody handed you a formula for its
                temperature, yet you already know something true about it: the hotter it
                is, the faster it drops. Written in symbols, that sentence is a{" "}
                <InlineTooltip
                    id="tooltip-intro-differential-equation"
                    tooltip="An equation that ties a quantity to how fast it is changing, instead of giving the quantity directly."
                    color="#2563EB"
                    bgColor="rgba(37, 99, 235, 0.12)"
                >
                    differential equation
                </InlineTooltip>.
            </EditableParagraph>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-intro-equation" maxWidth="xl">
        <Block id="intro-equation" padding="lg">
            <FormulaBlock
                latex="\clr{rate}{\frac{dT}{dt}} = -k\,(\clr{soln}{T} - \clr{room}{20})"
                colorMap={{ rate: "#F7B23B", soln: "#62D0AD", room: "#8E90F5" }}
            />
        </Block>
    </StackLayout>,

    <StackLayout key="layout-intro-equation-gloss" maxWidth="xl">
        <Block id="intro-equation-gloss" padding="sm">
            <EditableParagraph id="para-intro-equation-gloss" blockId="intro-equation-gloss">
                On the left is{" "}
                <InlineSpotColor
                    id="spot-intro-rate"
                    varName="rateOfChange"
                    {...spotColorPropsFromDefinition(getVariableInfo('rateOfChange'))}
                >
                    how fast the temperature is changing
                </InlineSpotColor>
                . On the right is the gap between the cup and the{" "}
                <InlineSpotColor
                    id="spot-intro-room"
                    varName="roomTemperature"
                    {...spotColorPropsFromDefinition(getVariableInfo('roomTemperature'))}
                >
                    20 °C room
                </InlineSpotColor>
                . The equation simply insists that the two go together.
            </EditableParagraph>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-intro-promise" maxWidth="xl">
        <Block id="intro-promise" padding="sm">
            <EditableParagraph id="para-intro-promise" blockId="intro-promise">
                Equations like this describe populations, medicine in your bloodstream and
                a phone battery draining. Here we take the friendliest family of them, the{" "}
                <InlineTooltip
                    id="tooltip-intro-first-order-separable"
                    tooltip="First order: only the first derivative appears. Separable: every y can be moved to one side of the equation and every x to the other."
                    color="#2563EB"
                    bgColor="rgba(37, 99, 235, 0.12)"
                >
                    first order separable
                </InlineTooltip>{" "}
                ones, and learn to unpick them until a single curve
                falls out. Integration, the constant you already know to keep, and steady
                rearranging of fractions is all the toolkit needed.
            </EditableParagraph>
        </Block>
    </StackLayout>,
];
