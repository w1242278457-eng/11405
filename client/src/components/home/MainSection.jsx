import { memo, useMemo, useEffect, useState, useCallback, useRef } from "react";
import {
  getPostsAction,
} from "../../redux/actions/postActions";
import { useSelector, useDispatch } from "react-redux";
import Post from "../post/Post";
import CommonLoading from "../loader/CommonLoading";
import Home from "../../assets/home.jpg";
import { getPostsList, getPostIds } from "../../redux/reducers/posts";

const MemoizedPost = memo(Post);

const LoadMoreButton = ({ onClick, isLoading }) => (
  <button
    className="bg-primary hover:bg-blue-700 text-sm text-white font-semibold rounded-md w-full p-2 my-3"
    onClick={onClick}
    disabled={isLoading}
  >
    {isLoading ? "Loading..." : "Load More Posts"}
  </button>
);

const MainSection = ({ userData }) => {
  const dispatch = useDispatch();
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const postsState = useSelector((state) => state.posts?.posts);
  const totalPosts = useSelector((state) => state.posts?.totalPosts);
  const [isLoadMoreLoading, setIsLoadMoreLoading] = useState(false);
  const isRequestingRef = useRef(false);

  const posts = useMemo(() => getPostsList(postsState), [postsState]);
  const postIds = useMemo(() => getPostIds(postsState), [postsState]);
  
  const hasCachedData = postIds.length > 0;

  const LIMIT = 10;

  const fetchPosts = useCallback((skip, isRefresh = false) => {
    if (isRequestingRef.current) return;
    isRequestingRef.current = true;

    return dispatch(getPostsAction(LIMIT, skip)).finally(() => {
      isRequestingRef.current = false;
      setIsInitialLoading(false);
    });
  }, [dispatch, LIMIT]);

  useEffect(() => {
    if (userData) {
      if (hasCachedData) {
        setIsInitialLoading(false);
      }
      fetchPosts(0, true);
    }
  }, [userData, fetchPosts, hasCachedData]);

  const handleLoadMore = useCallback(() => {
    if (isRequestingRef.current || posts.length >= totalPosts) return;
    setIsLoadMoreLoading(true);
    fetchPosts(posts.length).finally(() => {
      setIsLoadMoreLoading(false);
    });
  }, [fetchPosts, posts.length, totalPosts]);

  const memoizedPosts = useMemo(() => {
    return posts.map((post) => <MemoizedPost key={post._id} post={post} />);
  }, [posts]);

  if (isInitialLoading && !hasCachedData) {
    return (
      <div className="flex justify-center items-center h-screen">
        <CommonLoading />
      </div>
    );
  }
  return (
    <>
      <div>{memoizedPosts}</div>

      {posts.length > 0 && posts.length < totalPosts && (
        <LoadMoreButton
          onClick={handleLoadMore}
          isLoading={isLoadMoreLoading}
        />
      )}

      {posts.length === 0 && (
        <div className="text-center text-gray-700 flex justify-center items-center flex-col">
          <p className="py-5 font-semibold">
            No posts to show. Join a community and post something.
          </p>
          <img loading="lazy" src={Home} alt="no post" />
        </div>
      )}
    </>
  );
};

export default MainSection;
