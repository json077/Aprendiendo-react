import './CardFacebook.css'
import { FuctionButton } from './FuctionButton'

export function CardFacebook ({name, userName, isfollowing, postUser}) {
    return (
      <article  className="card-facebook-post">
        <div className="card-facebook-post__header">
            <div  className="card-facebook-post__user-detail">
                <div className='Avatar'>
                    <img src={`https://unavatar.io/${userName}`} alt={name} />
                </div>
                <div className="UserInfo">
                    <div className="UserInfo__header">
                        <strong className="UserInfo__name">{name}</strong>
                        <div className='Buttong'>
                            <button className={`Buttong__button ${isfollowing ? 'Buttong__button--following' : 'Buttong__button--follow'}`}>
                                {isfollowing ? 'Following' : 'Follow'}
                            </button>
                        </div>
                    </div>
                    <div className='CardFacebook-iconos'>
                        <span>🌎</span>
                        <span>1h</span>
                    </div>
                </div>
            </div>
            <button className="card-facebook-post__menu-button">⋯</button>
        </div>

        <p className="card-facebook-post__text">Este es un texto de relleno</p>

        {postUser && (
            <div  className="card-facebook-post__image">
                <img src={postUser.imagen} alt="Post" />
            </div>
        )}

        <div  className="card-facebook-post__actions">
            <button className="card-facebook-post__action-button">
                <FuctionButton></FuctionButton>
            </button>
            <button className="card-facebook-post__action-button">
                <span>💬</span> Comentar
            </button>
            <button className="card-facebook-post__action-button">
                <span>↗️</span> Compartir
            </button>
        </div>
      </article>
    )
}