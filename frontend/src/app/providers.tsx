// D:\ICT_Final\EduTrack\frontend\src\app\providers.tsx
'use client'

import { ChakraProvider, extendTheme } from '@chakra-ui/react'

const theme = extendTheme({
    colors: {
        brand: {
            50: "#e6f0ff", 100: "#bfd9ff", 200: "#99c2ff", 300: "#73abff", 400: "#4d94ff",
            500: "#267dff",
            600: "#1f67cc", 700: "#185099", 800: "#113a66", 900: "#0b2333",
        },
    },
    components: {
        Button: {
            variants: {
                solid: (props: any) => ({
                    bg: props.colorScheme === 'blue' ? 'brand.500' : undefined,
                    _hover: {
                        bg: props.colorScheme === 'blue' ? 'brand.600' : undefined,
                    },
                }),
            },
        },
        Input: {
            baseStyle: {
                field: {
                    _focus: {
                        borderColor: 'brand.500',
                        boxShadow: '0 0 0 1px var(--chakra-colors-brand-500)',
                    },
                },
            },
        },
        Alert: {
            variants: {
                subtle: (props: any) => ({
                    container: {
                        bg: props.status === 'error' ? 'red.50' : undefined,
                        borderColor: props.status === 'error' ? 'red.500' : undefined,
                        color: props.status === 'error' ? 'red.700' : undefined,
                    },
                }),
            },
        },
    },
});

export function Providers({ children }: { children: React.ReactNode }) {
  return <ChakraProvider theme={theme}>{children}</ChakraProvider>
}