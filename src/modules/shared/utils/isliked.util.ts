export interface Like {
  id: string;
  userId: string;
}

export function isPostLikedByUser(likes: any, currentUserId?: string): boolean {
  

  if (!currentUserId) {
   
    return false;
  }
  
  if (Array.isArray(likes)) {
    const result = likes.some(like => {

      return like.userId === currentUserId;
    });

    return result;
  }
  
  if (likes && typeof likes === 'object' && 'userId' in likes) {
    const result = likes.userId === currentUserId;

    return result;
  }

  return false;
}