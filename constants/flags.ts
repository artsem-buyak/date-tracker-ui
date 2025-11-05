// SVG Flag imports
import AeFlag from '@/assets/flags/ae.svg';
import ArFlag from '@/assets/flags/ar.svg';
import AuFlag from '@/assets/flags/au.svg';
import BrFlag from '@/assets/flags/br.svg';
import CaFlag from '@/assets/flags/ca.svg';
import ChFlag from '@/assets/flags/ch.svg';
import ClFlag from '@/assets/flags/cl.svg';
import CnFlag from '@/assets/flags/cn.svg';
import DeFlag from '@/assets/flags/de.svg';
import DkFlag from '@/assets/flags/dk.svg';
import EsFlag from '@/assets/flags/es.svg';
import FrFlag from '@/assets/flags/fr.svg';
import GbFlag from '@/assets/flags/gb.svg';
import GrFlag from '@/assets/flags/gr.svg';
import InFlag from '@/assets/flags/in.svg';
import ItFlag from '@/assets/flags/it.svg';
import JpFlag from '@/assets/flags/jp.svg';
import KrFlag from '@/assets/flags/kr.svg';
import MxFlag from '@/assets/flags/mx.svg';
import NlFlag from '@/assets/flags/nl.svg';
import NoFlag from '@/assets/flags/no.svg';
import PlFlag from '@/assets/flags/pl.svg';
import PtFlag from '@/assets/flags/pt.svg';
import RuFlag from '@/assets/flags/ru.svg';
import SeFlag from '@/assets/flags/se.svg';
import SgFlag from '@/assets/flags/sg.svg';
import ThFlag from '@/assets/flags/th.svg';
import TrFlag from '@/assets/flags/tr.svg';
import UsFlag from '@/assets/flags/us.svg';
import ZaFlag from '@/assets/flags/za.svg';

// Flag SVG components mapping
export const FLAG_SVGS: { [key: string]: any } = {
    CA: CaFlag,
    US: UsFlag,
    GB: GbFlag,
    FR: FrFlag,
    DE: DeFlag,
    ES: EsFlag,
    IT: ItFlag,
    JP: JpFlag,
    CN: CnFlag,
    AU: AuFlag,
    BR: BrFlag,
    MX: MxFlag,
    IN: InFlag,
    RU: RuFlag,
    KR: KrFlag,
    NL: NlFlag,
    CH: ChFlag,
    SE: SeFlag,
    NO: NoFlag,
    DK: DkFlag,
    PL: PlFlag,
    PT: PtFlag,
    GR: GrFlag,
    TR: TrFlag,
    TH: ThFlag,
    SG: SgFlag,
    AE: AeFlag,
    AR: ArFlag,
    CL: ClFlag,
    ZA: ZaFlag,
};

// Fallback emoji flags
export const FLAG_EMOJIS: { [key: string]: string } = {
    CA: '🇨🇦',
    US: '🇺🇸',
    GB: '🇬🇧',
    FR: '🇫🇷',
    DE: '🇩🇪',
    ES: '🇪🇸',
    IT: '🇮🇹',
    JP: '🇯🇵',
    CN: '🇨🇳',
    AU: '🇦🇺',
    BR: '🇧🇷',
    MX: '🇲🇽',
    IN: '🇮🇳',
    RU: '🇷🇺',
    KR: '🇰🇷',
    NL: '🇳🇱',
    CH: '🇨🇭',
    SE: '🇸🇪',
    NO: '🇳🇴',
    DK: '🇩🇰',
    PL: '🇵🇱',
    PT: '🇵🇹',
    GR: '🇬🇷',
    TR: '🇹🇷',
    TH: '🇹🇭',
    SG: '🇸🇬',
    AE: '🇦🇪',
    AR: '🇦🇷',
    CL: '🇨🇱',
    ZA: '🇿🇦',
};

export function getFlagSVG(countryCode: string) {
    return FLAG_SVGS[countryCode.toUpperCase()] || null;
}

export function getFlagEmoji(countryCode: string) {
    return FLAG_EMOJIS[countryCode.toUpperCase()] || '🏳️';
}

