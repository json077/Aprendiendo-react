import { useState } from "react";

const reactions = ["👍", "❤️", "😂", "😮", "😢", "😡"];

export function FuctionButton() {
  const [reaction, setReaction] = useState(null);
  const [showReactions, setShowReactions] = useState(false);

  return (
    <div
      className="reaction-container"
      onMouseLeave={() => setShowReactions(false)}
    >
      <button
        className="card-facebook-post__action-button"
        onClick={() => setReaction("👍")}
        onMouseEnter={() => setShowReactions(true)}
      >
        <span>{reaction ?? "👍"}</span>
        {reaction ? " Te gusta" : " Me gusta"}
      </button>

      {showReactions && (
        <div className="reactions">
          {reactions.map((emoji) => (
            <span
              key={emoji}
              className="reaction"
              onClick={() => setReaction(emoji)}
            >
              {emoji}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
