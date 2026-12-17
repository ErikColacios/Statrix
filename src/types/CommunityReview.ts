type CommunityReview = {
  review_id: string;
  user_id: string;
  user_name: string;
  user_avatar: string | null;
  game_id: number;
  game_name: string;
  game_base_image: string;
  body: string;
  review_date: Date;
  game_score: number;
  likes: number;
  liked_by_user: number;
}
