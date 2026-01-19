import "./App.css";
import {Twitter} from './Twitter' 

  const users = [
    {
        userName: 'midudev',
        name: 'Migel Angel Duran',
        isFollowing: true
    },
    {
        userName: 'json',
        name: 'Jason Melendez',
        isFollowing: false
    },
    {
        userName: 'Pabel',
        name: 'Pabel Andino',
        isFollowing: true
    }
  ]
  export function App() {
  return (
    <section className="App">
        {
      users.map(user => {
        const {userName, name, isFollowing} = user
        return (
           <Twitter
            key={userName}
            userName={userName}
            initialIsFollowing={isFollowing}
          >
            {name}
          </Twitter>
        )
      })
    }
    </section>
  );
}
