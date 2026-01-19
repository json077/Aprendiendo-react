import { useState } from "react";

export function Twitter({ userName, children, initialIsFollowing }) {

console.log('[TwitterFollowCard] render with userName: ', userName)

const [isFollowing, setFollowing] = useState(initialIsFollowing)

  const text = isFollowing ? "Siguiendo" : "Seguir";
  const buttonClassName = isFollowing
  ? 'tw-follwCard-button is-following'
  : 'tw-follwCard-button'

  const handleClick = () => {
    setFollowing(!isFollowing)
  }
  return (
    <article className="tw-follwCard">
      <header className="tw-follwCard-header">
        <img
          className="tw-follwCard-avatar"
          src={`https://unavatar.io/${userName}`}
          alt={name}
        />
        <div className="tw-follwCard-info">
          <strong>{children} </strong>
          <span className="tw-follwCard-info-user">
            @{userName}
          </span>
        </div>
      </header>
      <aside>
        <button className={buttonClassName} onClick={handleClick}>
            {text}
        </button>
      </aside>
    </article>
  );
}
