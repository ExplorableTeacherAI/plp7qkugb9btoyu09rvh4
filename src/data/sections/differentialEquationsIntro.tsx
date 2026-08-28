import { type ReactElement } from "react";
import { StackLayout } from "@/components/layouts";
import { Block } from "@/components/templates";
import { EditableH1, EditableParagraph } from "@/components/atoms";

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
                is, the faster it drops. Written in symbols, that sentence is a
                differential equation.
            </EditableParagraph>
        </Block>
    </StackLayout>,

    <StackLayout key="layout-intro-promise" maxWidth="xl">
        <Block id="intro-promise" padding="sm">
            <EditableParagraph id="para-intro-promise" blockId="intro-promise">
                Equations like this describe populations, medicine in your bloodstream and
                a phone battery draining. Here we take the friendliest family of them, the
                first order separable ones, and learn to unpick them until a single curve
                falls out. Integration, the constant you already know to keep, and steady
                rearranging of fractions is all the toolkit needed.
            </EditableParagraph>
        </Block>
    </StackLayout>,
];
