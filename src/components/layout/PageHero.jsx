// Синяя шапка раздела кабинета: круглая иконка слева, заголовок («лёгкое» слово + жирное),
// счётчик-бейдж справа и необязательные кнопка, картинка и содержимое снизу (фильтры, вкладки).
// Белая карточка под шапкой слегка наезжает на неё (lap). Стили: cabinet-blue.css
export default function PageHero({ icon: Icon, light, bold, lead, badge, action, image, lap = true, children }) {
  return (
    <header className={`ph${lap ? ' ph--lap' : ''}${image ? ' ph--img' : ''}`}>
      <div className="ph-main">
        {Icon && <span className="ph-icon" aria-hidden="true"><Icon size={28} strokeWidth={1.7} /></span>}
        <div className="ph-text">
          <h1>
            {light && <>{light}{bold ? ' ' : ''}</>}
            {bold && <b>{bold}</b>}
          </h1>
          {lead && <p className="ph-lead">{lead}</p>}
        </div>
        {badge && <span className="ph-badge">{badge}</span>}
        {action && <div className="ph-action">{action}</div>}
      </div>
      {children && <div className="ph-body">{children}</div>}
      {image && <img className="ph-img" src={image} alt="" />}
    </header>
  )
}
