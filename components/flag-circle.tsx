import { getFlagSVG } from '@/constants/flags';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

interface FlagCircleProps {
    codes: string[];
    size: number;
    style?: StyleProp<ViewStyle>;
}

// Each half shows the centre of its flag. The flag assets are circles, so a flag shifted
// sideways leaves gaps at the seam; sqrt(1.25) is the smallest scale that covers the half.
const SPLIT_FLAG_SCALE = Math.sqrt(1.25);

function Flag({ code, size }: { code: string; size: number }) {
    const FlagSVG = getFlagSVG(code);
    if (!FlagSVG) return null;
    return <FlagSVG width={size} height={size} viewBox="0 0 512 512" />;
}

export function FlagCircle({ codes, size, style }: FlagCircleProps) {
    const circle = { width: size, height: size, borderRadius: size / 2 };

    if (codes.length === 0) return <View style={[styles.circle, circle, style]} />;

    if (codes.length === 1) {
        return (
            <View style={[styles.circle, circle, style]}>
                <Flag code={codes[0]} size={size} />
            </View>
        );
    }

    const half = size / 2;
    const flagSize = size * SPLIT_FLAG_SCALE;
    const centred = { marginLeft: size / 4 - flagSize / 2, marginTop: (size - flagSize) / 2 };

    return (
        <View style={[styles.circle, styles.split, circle, style]}>
            {codes.slice(0, 2).map((code) => (
                <View key={code} style={[styles.half, { width: half, height: size }]}>
                    <View style={centred}>
                        <Flag code={code} size={flagSize} />
                    </View>
                </View>
            ))}
            <View style={[styles.divider, { left: half - 0.5, height: size }]} />
        </View>
    );
}

const styles = StyleSheet.create({
    circle: {
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'transparent',
    },
    split: {
        flexDirection: 'row',
    },
    half: {
        overflow: 'hidden',
    },
    divider: {
        position: 'absolute',
        top: 0,
        width: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.85)',
    },
});
