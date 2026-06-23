interface IconProps {
    name: 'noodles' | 'dumpling' | 'curry' | 'dessert' | 'pasta' | 'salad' | 'friends' | 'pin' | 'star' | 'home' | 'search' | 'plus'
    className?: string
}

const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

export default function Icon({ name, className }: IconProps) {
    const paths = {
        noodles: <><path d="M8 10c1.5-3 3.5-3 5 0s3.5 3 5 0" /><path d="M5 12h22l-2 12H7L5 12Z" /><path d="M10 24v2h12v-2" /><path d="m20 4 7 7M23 3l6 6" /></>,
        dumpling: <><path d="M5 20c1-8 6-13 11-13s10 5 11 13c-5 5-17 5-22 0Z" /><path d="M8 17c2 2 4 3 8 3s6-1 8-3" /><path d="m11 10 1 5m4-7v7m5-5-1 5" /></>,
        curry: <><path d="M5 13h22c-1 9-5 13-11 13S6 22 5 13Z" /><path d="M8 13c1-4 4-6 8-6s7 2 8 6" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="10" r="1" /><path d="M9 26h14" /></>,
        dessert: <><path d="M8 13h16l-2 13H10L8 13Z" /><path d="M7 13c1-4 4-6 9-6s8 2 9 6" /><path d="M16 7V4" /><circle cx="16" cy="3" r="1.5" /><path d="M11 18h10" /></>,
        pasta: <><path d="M6 12h20l-2 13H8L6 12Z" /><path d="M10 9c2-3 4 3 6 0s4 3 6 0" /><path d="M11 25h10" /></>,
        salad: <><path d="M6 14h20c-1 8-5 12-10 12S7 22 6 14Z" /><path d="M10 13c0-4 3-6 6-3 1-5 6-5 7 0 3-1 4 1 3 4" /><path d="M10 26h12" /></>,
        friends: <><circle cx="12" cy="11" r="4" /><circle cx="22" cy="12" r="3" /><path d="M4 26c1-6 4-9 8-9s7 3 8 9" /><path d="M19 19c4-1 7 2 8 7" /></>,
        pin: <><path d="M25 13c0 7-9 15-9 15S7 20 7 13a9 9 0 1 1 18 0Z" /><circle cx="16" cy="13" r="3" /></>,
        star: <path d="m16 4 3.5 7.2 8 .9-5.8 5.5 1.5 7.9-7.2-3.8-7.2 3.8 1.5-7.9-5.8-5.5 8-.9L16 4Z" />,
        home: <><path d="m5 15 11-9 11 9" /><path d="M8 13v14h16V13M13 27v-8h6v8" /></>,
        search: <><circle cx="14" cy="14" r="8" /><path d="m20 20 7 7" /></>,
        plus: <><circle cx="16" cy="16" r="12" /><path d="M16 10v12M10 16h12" /></>,
    }

    return <svg className={className} viewBox="0 0 32 32" aria-hidden="true" focusable="false" {...common}>{paths[name]}</svg>
}
