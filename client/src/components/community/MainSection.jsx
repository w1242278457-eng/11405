import { memo, useEffect, useMemo, useState, useCallback, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  getComPostsAction,
} from "../../redux/actions/postActions";
import PostForm from "../form/PostForm";
import Post from "../post/Post";
import FollowingUsersPosts from "./FollowingUsersPosts";
import CommonLoading from "../loader/CommonLoading";
import { getPostsList, getPostIds } from "../../redux/reducers/posts";

const MemoizedPost = memo(Post);

const MainSection = () => {
  const dispatch = useDispatch();

  const communityData = useSelector((state) => state.community?.communityData);
  const communityPostsState = useSelector((state) => state.posts?.communityPosts);

  const totalCommunityPosts = useSelector(
    (state) => state.posts?.totalCommunityPosts
  );

  const communityPosts = useMemo(() => getPostsList(communityPostsState), [communityPostsState]);
  const communityPostIds = useMemo(() => getPostIds(communityPostsState), [communityPostsState]);
  
  const hasCachedData = communityPostIds.length > 0;

  const [activeTab, setActiveTab] = useState("All posts");
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isLoadMoreLoading, setIsLoadMoreLoading] = useState(false);
  const isRequestingRef = useRef(false);
  const LIMIT = 10;

  const postError = useSelector((state) => state.posts?.postError);

  const fetchPosts = useCallback((communityId, skip, isRefresh = false) => {
    if (isRequestingRef.current) return;
    isRequestingRef.current = true;

    return dispatch(getComPostsAction(communityId, LIMIT, skip)).finally(() => {
      isRequestingRef.current = false;
      setIsInitialLoading(false);
    });
  }, [dispatch, LIMIT]);

  useEffect(() => {
    const fetchInitialPosts = async () => {
      if (communityData?._id) {
        if (hasCachedData) {
          setIsInitialLoading(false);
        }
        fetchPosts(communityData._id, 0, true);
      }
    };

    fetchInitialPosts();
  }, [dispatch, communityData, fetchPosts, hasCachedData]);

  const handleLoadMore = useCallback(() => {
    if (
      isRequestingRef.current ||
      communityPosts.length === 0 ||
      communityPosts.length >= totalCommunityPosts
    ) {
      return;
    }
    setIsLoadMoreLoading(true);
    fetchPosts(communityData._id, communityPosts.length).finally(() => {
      setIsLoadMoreLoading(false);
    });
  }, [fetchPosts, communityData, communityPosts.length, totalCommunityPosts]);

  const memoizedCommunityPosts = useMemo(() => {
    return communityPosts?.map((post) => (
      <MemoizedPost key={post._id} post={post} />
    ));
  }, [communityPosts]);

  if (isInitialLoading && !hasCachedData) {
    return (
      <div className="main-section flex items-center justify-center h-screen">
        <CommonLoading />
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <ul className="flex">
        <li
          className={`${
            activeTab === "All posts"
              ? "border-blue-500 bg-primary rounded-md text-white"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          } flex-1 cursor-pointer text-center py-2 px-1 border-b-2 font-medium`}
          onClick={() => setActiveTab("All posts")}
        >
          All post
        </li>
        <li
          className={`${
            activeTab === "You're following"
              ? "border-blue-500 bg-primary rounded-md text-white"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          } flex-1 cursor-pointer text-center py-2 px-1 border-b-2 font-medium`}
          onClick={() => setActiveTab("You're following")}
        >
          You're following
        </li>
      </ul>
      <div className="mt-4 flex flex-col gap-4">
        {activeTab === "All posts" && (
          <>
            <div className="mb-4">
              <PostForm
                communityId={communityData._id}
                communityName={communityData.name}
              />
            </div>
            {postError && (
              <div className="text-red-500 bg-red-100 border border-red-500 p-3 rounded-md text-center mx-auto">
                {postError}
              </div>
            )}

            <div>{memoizedCommunityPosts}</div>
            {communityPosts.length < totalCommunityPosts && (
              <button
                className="bg-primary hover:bg-blue-700 text-sm text-white font-semibold rounded-md w-full p-2 my-3"
                onClick={handleLoadMore}
                disabled={isLoadMoreLoading}
              >
                {isLoadMoreLoading ? "Loading..." : "Load More Posts"}
              </button>
            )}
          </>
        )}
        {activeTab === "You're following" && (
          <FollowingUsersPosts communityData={communityData} />
        )}
      </div>
    </div>
  );
};

export default MainSection;
