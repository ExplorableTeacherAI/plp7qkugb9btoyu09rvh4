/**
 * Variables Configuration
 * =======================
 * 
 * CENTRAL PLACE TO DEFINE ALL SHARED VARIABLES
 * 
 * This file defines all variables that can be shared across sections.
 * AI agents should read this file to understand what variables are available.
 * 
 * USAGE:
 * 1. Define variables here with their default values and metadata
 * 2. Use them in any section with: const x = useVar('variableName', defaultValue)
 * 3. Update them with: setVar('variableName', newValue)
 */

import { type VarValue } from '@/stores';

/**
 * Variable definition with metadata
 */
export interface VariableDefinition {
    /** Default value */
    defaultValue: VarValue;
    /** Human-readable label */
    label?: string;
    /** Description for AI agents */
    description?: string;
    /** Variable type hint */
    type?: 'number' | 'text' | 'boolean' | 'select' | 'array' | 'object' | 'spotColor' | 'linkedHighlight';
    /** Unit (e.g., 'Hz', '°', 'm/s') - for numbers */
    unit?: string;
    /** Minimum value (for number sliders) */
    min?: number;
    /** Maximum value (for number sliders) */
    max?: number;
    /** Step increment (for number sliders) */
    step?: number;
    /** Display color for InlineScrubbleNumber / InlineSpotColor (e.g. '#D81B60') */
    color?: string;
    /** Options for 'select' type variables */
    options?: string[];
    /** Placeholder text for text inputs */
    placeholder?: string;
    /**
     * Correct answer for cloze input validation.
     * Accepts a single string, pipe-separated alternates (e.g. "first | 1 | 1st"),
     * or an array of accepted answers (e.g. ["first", "1", "1st"]).
     */
    correctAnswer?: string | string[];
    /** Whether cloze matching is case sensitive */
    caseSensitive?: boolean;
    /** Background color for inline components */
    bgColor?: string;
    /** Schema hint for object types (for AI agents) */
    schema?: string;
}

/**
 * =====================================================
 * 🎯 DEFINE YOUR VARIABLES HERE
 * =====================================================
 * 
 * SUPPORTED TYPES:
 * 
 * 1. NUMBER (slider):
 *    { defaultValue: 5, type: 'number', min: 0, max: 10, step: 1 }
 * 
 * 2. TEXT (free text):
 *    { defaultValue: 'Hello', type: 'text', placeholder: 'Enter text...' }
 * 
 * 3. SELECT (dropdown):
 *    { defaultValue: 'sine', type: 'select', options: ['sine', 'cosine', 'tangent'] }
 * 
 * 4. BOOLEAN (toggle):
 *    { defaultValue: true, type: 'boolean' }
 * 
 * 5. ARRAY (list of numbers):
 *    { defaultValue: [1, 2, 3], type: 'array' }
 * 
 * 6. OBJECT (complex data):
 *    { defaultValue: { x: 5, y: 10 }, type: 'object', schema: '{ x: number, y: number }' }
 */
export const variableDefinitions: Record<string, VariableDefinition> = {
    // ─────────────────────────────────────────
    // Lesson-wide colour roles (prose, formulas and figures share these)
    //   solution curve / T / y and its draggable start → teal  #62D0AD
    //   rate of change / slope / direction strokes      → amber #F7B23B
    //   room temperature (20 °C)                         → indigo #8E90F5
    //   constant of integration (C, A)                   → rose  #F8A0CD
    // ─────────────────────────────────────────
    rateOfChange: {
        defaultValue: 'rate of change',
        type: 'spotColor',
        label: 'Rate of change',
        description: 'Colour for rates and slopes: dT/dt, dy/dx, the direction strokes and the tangent',
        color: '#F7B23B',
    },
    roomTemperature: {
        defaultValue: 'room temperature',
        type: 'spotColor',
        label: 'Room temperature',
        description: 'Colour for the 20 °C room temperature line and the 20 in the cooling formulas',
        color: '#8E90F5',
    },
    integrationConstant: {
        defaultValue: 'constant',
        type: 'spotColor',
        label: 'Constant of integration',
        description: 'Colour for the constant of integration (C, A) and the family of curves it generates',
        color: '#F8A0CD',
        bgColor: 'rgba(248, 160, 205, 0.25)',
    },

    // ─────────────────────────────────────────
    // Section 2 — An Equation About Change
    // ─────────────────────────────────────────
    coolingSeedTime: {
        defaultValue: 2,
        type: 'number',
        label: 'Start time',
        description: 'Minute at which the cup is poured (seed point of the solution curve)',
        unit: 'min',
        min: 0,
        max: 22,
        step: 0.5,
        color: '#62D0AD',
    },
    coolingSeedTemp: {
        defaultValue: 88,
        type: 'number',
        label: 'Start temperature',
        description: 'Temperature of the cup at the seed point',
        unit: '°C',
        min: 24,
        max: 96,
        step: 1,
        color: '#62D0AD',
    },
    answerFieldRead: {
        defaultValue: '',
        type: 'select',
        label: 'Reading the cooling curve',
        description: 'Temperature after 12 minutes for a cup starting at 60 °C',
        placeholder: '???',
        correctAnswer: '27 °C',
        options: ['27 °C', '45 °C', '60 °C'],
        color: '#8E90F5',
    },

    answerFieldDropBelow: {
        defaultValue: '',
        type: 'select',
        label: 'Time to fall below 30 °C',
        description: 'How long a 50 °C cup takes to drop below 30 °C',
        placeholder: '???',
        correctAnswer: '8 minutes',
        options: ['3 minutes', '8 minutes', '20 minutes'],
        color: '#8E90F5',
    },

    // ─────────────────────────────────────────
    // Section 3 — Separate, Then Integrate
    // ─────────────────────────────────────────
    slopeCheckX: {
        defaultValue: 1.2,
        type: 'number',
        label: 'Position along the solution curve',
        description: 'x-coordinate of the point sliding along y = sqrt(x^2 + 9)',
        min: 0.2,
        max: 4,
        step: 0.1,
        color: '#62D0AD',
    },
    separateStep: {
        defaultValue: 0,
        type: 'number',
        label: 'Worked example step',
        description: 'Index of the revealed step in the worked example',
        min: 0,
        max: 3,
        step: 1,
    },
    stepSeparateRight: {
        defaultValue: '',
        type: 'text',
        label: 'Separated right-hand side',
        description: 'What sits next to dx once the equation is separated',
        placeholder: '???',
        correctAnswer: ['x', 'x dx'],
        color: '#8E90F5',
    },
    stepConstantValue: {
        defaultValue: '',
        type: 'text',
        label: 'Constant for the worked example',
        description: 'Value of C once the point (0, 3) is used',
        placeholder: '???',
        correctAnswer: ['4.5', '9/2', '4,5'],
        color: '#8E90F5',
    },
    answerSeparateC: {
        defaultValue: '',
        type: 'text',
        label: 'Constant for a new starting point',
        description: 'Value of C for the curve through (0, 4)',
        placeholder: '???',
        correctAnswer: ['8'],
        color: '#8E90F5',
    },

    // ─────────────────────────────────────────
    // Section 4 — The Missing C
    // ─────────────────────────────────────────
    familyStartY: {
        defaultValue: 3,
        type: 'number',
        label: 'Starting height',
        description: 'y-value where the solution curve meets the y-axis',
        min: 1,
        max: 6,
        step: 1,
        color: '#62D0AD',
    },
    familyHighlight: {
        defaultValue: '',
        type: 'linkedHighlight',
        label: 'Family figure highlight',
        description: 'Which element of the family figure is highlighted',
        color: '#8E90F5',
        bgColor: 'rgba(142, 144, 245, 0.2)',
    },
    answerMissingCCount: {
        defaultValue: '',
        type: 'select',
        label: 'Curves without the constant',
        description: 'How many curves you can reach if the constant is dropped',
        placeholder: '???',
        correctAnswer: 'exactly one',
        options: ['exactly one', 'one for every starting point', 'none at all'],
        color: '#8E90F5',
    },
    answerFamilyK: {
        defaultValue: '',
        type: 'text',
        label: 'Curve through (0, 5)',
        description: 'The number added to x squared for the curve through (0, 5)',
        placeholder: '???',
        correctAnswer: ['25'],
        color: '#8E90F5',
    },

    // ─────────────────────────────────────────
    // Section 5 — Back to the Noodles
    // ─────────────────────────────────────────
    noodleStartTemp: {
        defaultValue: 88,
        type: 'number',
        label: 'Serving temperature',
        description: 'Temperature of the noodles the moment they are served',
        unit: '°C',
        min: 55,
        max: 95,
        step: 1,
        color: '#62D0AD',
    },
    noodleHighlight: {
        defaultValue: '',
        type: 'linkedHighlight',
        label: 'Noodle figure highlight',
        description: 'Which element of the linked noodle figures is highlighted',
        color: '#8E90F5',
        bgColor: 'rgba(142, 144, 245, 0.2)',
    },
    answerNoodleTemp10: {
        defaultValue: '',
        type: 'select',
        label: 'Temperature after ten minutes',
        description: 'Temperature of a 75 °C cup after ten minutes',
        placeholder: '???',
        correctAnswer: '32 °C',
        options: ['32 °C', '45 °C', '57 °C'],
        color: '#8E90F5',
    },
    answerNoodleA: {
        defaultValue: '',
        type: 'text',
        label: 'Constant A for a 75 °C cup',
        description: 'Value of A when the noodles are served at 75 °C',
        placeholder: '???',
        correctAnswer: ['55'],
        color: '#8E90F5',
    },

};

/**
 * Get all variable names (for AI agents to discover)
 */
export const getVariableNames = (): string[] => {
    return Object.keys(variableDefinitions);
};

/**
 * Get a variable's default value
 */
export const getDefaultValue = (name: string): VarValue => {
    return variableDefinitions[name]?.defaultValue ?? 0;
};

/**
 * Get a variable's metadata
 */
export const getVariableInfo = (name: string): VariableDefinition | undefined => {
    return variableDefinitions[name];
};

/**
 * Get all default values as a record (for initialization)
 */
export const getDefaultValues = (): Record<string, VarValue> => {
    const defaults: Record<string, VarValue> = {};
    for (const [name, def] of Object.entries(variableDefinitions)) {
        defaults[name] = def.defaultValue;
    }
    return defaults;
};

/**
 * Get number props for InlineScrubbleNumber from a variable definition.
 * Use with getVariableInfo(name) in blocks.tsx, or getExampleVariableInfo(name) in exampleBlocks.tsx.
 */
export function numberPropsFromDefinition(def: VariableDefinition | undefined): {
    defaultValue?: number;
    min?: number;
    max?: number;
    step?: number;
    color?: string;
} {
    if (!def || def.type !== 'number') return {};
    return {
        defaultValue: def.defaultValue as number,
        min: def.min,
        max: def.max,
        step: def.step,
        ...(def.color ? { color: def.color } : {}),
    };
}

/**
 * Get cloze input props for InlineClozeInput from a variable definition.
 * Use with getVariableInfo(name) in blocks.tsx, or getExampleVariableInfo(name) in exampleBlocks.tsx.
 */
/**
 * Get cloze choice props for InlineClozeChoice from a variable definition.
 * Use with getVariableInfo(name) in blocks.tsx.
 */
export function choicePropsFromDefinition(def: VariableDefinition | undefined): {
    placeholder?: string;
    color?: string;
    bgColor?: string;
} {
    if (!def || def.type !== 'select') return {};
    return {
        ...(def.placeholder ? { placeholder: def.placeholder } : {}),
        ...(def.color ? { color: def.color } : {}),
        ...(def.bgColor ? { bgColor: def.bgColor } : {}),
    };
}

/**
 * Get toggle props for InlineToggle from a variable definition.
 * Use with getVariableInfo(name) in blocks.tsx.
 */
export function togglePropsFromDefinition(def: VariableDefinition | undefined): {
    color?: string;
    bgColor?: string;
} {
    if (!def || def.type !== 'select') return {};
    return {
        ...(def.color ? { color: def.color } : {}),
        ...(def.bgColor ? { bgColor: def.bgColor } : {}),
    };
}

export function clozePropsFromDefinition(def: VariableDefinition | undefined): {
    placeholder?: string;
    color?: string;
    bgColor?: string;
    caseSensitive?: boolean;
} {
    if (!def || def.type !== 'text') return {};
    return {
        ...(def.placeholder ? { placeholder: def.placeholder } : {}),
        ...(def.color ? { color: def.color } : {}),
        ...(def.bgColor ? { bgColor: def.bgColor } : {}),
        ...(def.caseSensitive !== undefined ? { caseSensitive: def.caseSensitive } : {}),
    };
}

/**
 * Get spot-color props for InlineSpotColor from a variable definition.
 * Extracts the `color` field.
 *
 * @example
 * <InlineSpotColor
 *     varName="radius"
 *     {...spotColorPropsFromDefinition(getVariableInfo('radius'))}
 * >
 *     radius
 * </InlineSpotColor>
 */
export function spotColorPropsFromDefinition(def: VariableDefinition | undefined): {
    color: string;
} {
    return {
        color: def?.color ?? '#8B5CF6',
    };
}

/**
 * Get linked-highlight props for InlineLinkedHighlight from a variable definition.
 * Extracts the `color` and `bgColor` fields.
 *
 * @example
 * <InlineLinkedHighlight
 *     varName="activeHighlight"
 *     highlightId="radius"
 *     {...linkedHighlightPropsFromDefinition(getVariableInfo('activeHighlight'))}
 * >
 *     radius
 * </InlineLinkedHighlight>
 */
export function linkedHighlightPropsFromDefinition(def: VariableDefinition | undefined): {
    color?: string;
    bgColor?: string;
} {
    return {
        ...(def?.color ? { color: def.color } : {}),
        ...(def?.bgColor ? { bgColor: def.bgColor } : {}),
    };
}

/**
 * Build the `variables` prop for FormulaBlock from variable definitions.
 *
 * Takes an array of variable names and returns the config map expected by
 * `<FormulaBlock variables={...} />`.
 *
 * @example
 * import { scrubVarsFromDefinitions } from './variables';
 *
 * <FormulaBlock
 *     latex="\scrub{mass} \times \scrub{accel}"
 *     variables={scrubVarsFromDefinitions(['mass', 'accel'])}
 * />
 */
export function scrubVarsFromDefinitions(
    varNames: string[],
): Record<string, { min?: number; max?: number; step?: number; color?: string }> {
    const result: Record<string, { min?: number; max?: number; step?: number; color?: string }> = {};
    for (const name of varNames) {
        const def = variableDefinitions[name];
        if (!def) continue;
        result[name] = {
            ...(def.min !== undefined ? { min: def.min } : {}),
            ...(def.max !== undefined ? { max: def.max } : {}),
            ...(def.step !== undefined ? { step: def.step } : {}),
            ...(def.color ? { color: def.color } : {}),
        };
    }
    return result;
}
