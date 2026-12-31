import Link from 'next/link';

const TABS=[
  ['/','Home','🏠'],
  ['/schedule','Schedule','📅'],
  ['/search','Search','🔍'],
  ['/history','History','🕘'],
  ['/account','Account','👤']
] as const;

export default function DxBar({active}:{active:string}){
  return <nav className="dx-bar">
    {TABS.map(([href,name,icon])=>(
      <Link key={href} href={href} className={active===href?'on':''}>
        <b>{icon}</b><span>{name}</span>
      </Link>
    ))}
  </nav>;
}
