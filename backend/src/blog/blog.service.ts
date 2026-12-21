import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PaginationDto } from '../common/pagination.dto';
import { CreatePostDto, UpdatePostDto, AddCommentDto, CreateCategoryDto, UpdateCategoryDto } from './dto/blog.dto';
import { BlogFilterDto } from './dto/blog-filter.dto';

/**
 * Service quản lý nghiệp vụ blog: danh mục, bài viết, bình luận người dùng và kiểm duyệt bình luận.
 */
@Injectable()
export class BlogService {
  constructor(private readonly prisma: PrismaService) { }

  /**
   * Lấy toàn bộ danh sách danh mục bài viết blog.
   */
  async getCategories() {
    return await this.prisma.blog_categories.findMany({
      orderBy: { category_name: 'asc' },
    });
  }

  /**
   * Tạo mới danh mục bài viết blog.
   */
  async createCategory(dto: CreateCategoryDto) {
    const existing = await this.prisma.blog_categories.findUnique({ where: { slug: dto.slug } });
    if (existing) throw new BadRequestException('Đường dẫn danh mục (slug) đã tồn tại');

    return await this.prisma.blog_categories.create({
      data: {
        category_name: dto.category_name,
        slug: dto.slug,
      }
    });
  }

  /**
   * Cập nhật thông tin danh mục blog theo ID (kiểm tra trùng slug).
   */
  async updateCategory(id: number, dto: UpdateCategoryDto) {
    // B1: Kiểm tra danh mục tồn tại và chỉ check trùng slug nếu người dùng thay đổi slug mới
    const category = await this.prisma.blog_categories.findUnique({ where: { blog_category_id: id } });
    if (!category) throw new NotFoundException('Danh mục không tồn tại');

    if (dto.slug && dto.slug !== category.slug) {
      const existing = await this.prisma.blog_categories.findUnique({ where: { slug: dto.slug } });
      if (existing) throw new BadRequestException('Đường dẫn danh mục (slug) đã tồn tại');
    }

    // B2: Lưu cập nhật tên và slug danh mục
    return await this.prisma.blog_categories.update({
      where: { blog_category_id: id },
      data: {
        category_name: dto.category_name,
        slug: dto.slug,
      }
    });
  }

  /**
   * Xóa danh mục blog theo ID nếu không còn bài viết trực thuộc.
   */
  async deleteCategory(id: number) {
    // Đếm số bài viết trực thuộc danh mục trước khi xóa để tránh lỗi toàn vẹn dữ liệu
    const category = await this.prisma.blog_categories.findUnique({ 
      where: { blog_category_id: id },
      include: { _count: { select: { blog_posts: true } } }
    });
    
    if (!category) throw new NotFoundException('Danh mục không tồn tại');
    
    if (category._count.blog_posts > 0) {
      throw new BadRequestException('Không thể xóa danh mục đang có bài viết');
    }

    await this.prisma.blog_categories.delete({ where: { blog_category_id: id } });
    return { message: 'Đã xóa danh mục thành công' };
  }

  /**
   * Lấy danh sách bài viết blog có lọc theo danh mục, tìm kiếm từ khóa và phân trang.
   */
  async getAllPosts(query: BlogFilterDto) {
    // B1: Tính phân trang và chỉ lọc các bài viết đã xuất bản (kèm lọc danh mục và từ khóa tiêu đề/tóm tắt)
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = { is_published: true };
    if (query.category_id) {
      where.blog_category_id = query.category_id;
    }
    if (query.search) {
      where.OR = [
        { title: { contains: query.search } },
        { summary: { contains: query.search } },
      ];
    }

    const orderBy: any = {};
    if (query.sortBy) {
      orderBy[query.sortBy] = query.sortOrder || 'desc';
    } else {
      orderBy.published_at = 'desc';
    }

    const [data, total] = await Promise.all([
      this.prisma.blog_posts.findMany({
        where,
        skip,
        take: limit,
        include: { category: true, author: { select: { full_name: true, avatar_url: true } } },
        orderBy,
      }),
      this.prisma.blog_posts.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Lấy chi tiết bài viết blog theo slug và tăng lượt xem (`view_count`).
   */
  async getPostBySlug(slug: string) {
    // B1: Tìm bài viết theo slug và chặn truy cập nếu bài viết chưa được xuất bản
    const post = await this.prisma.blog_posts.findUnique({
      where: { slug },
      include: {
        category: true,
        author: { select: { full_name: true, avatar_url: true } },
      },
    });

    if (!post || !post.is_published) {
      throw new NotFoundException('Bài viết không tồn tại');
    }

    // B2: Cộng dồn view_count bất đồng bộ để không làm chậm thời gian phản hồi đọc bài
    // Tăng lượt view (Fire and forget)
    this.prisma.blog_posts.update({
      where: { post_id: post.post_id },
      data: { view_count: { increment: 1 } },
    }).catch(console.error);

    return post;
  }

  /**
   * Lấy danh sách bài viết liên quan cùng danh mục dựa trên slug bài viết hiện tại.
   */
  async getRelatedPosts(slug: string) {
    const post = await this.prisma.blog_posts.findUnique({ where: { slug } });
    if (!post) throw new NotFoundException('Bài viết không tồn tại');

    return await this.prisma.blog_posts.findMany({
      where: {
        blog_category_id: post.blog_category_id,
        is_published: true,
        post_id: { not: post.post_id }
      },
      take: 3,
      orderBy: { view_count: 'desc' },
      include: { category: true, author: { select: { full_name: true, avatar_url: true } } }
    });
  }

  /**
   * Thêm bình luận mới (hoặc phản hồi bình luận cha) cho bài viết.
   */
  async addComment(postId: number, userId: number | null, data: AddCommentDto) {
    // Kiểm tra bài viết tồn tại; người dùng đã đăng nhập được duyệt tự động, khách vãng lai phải chờ kiểm duyệt
    const post = await this.prisma.blog_posts.findUnique({ where: { post_id: postId } });
    if (!post) throw new NotFoundException('Bài viết không tồn tại');

    return await this.prisma.blog_comments.create({
      data: {
        post_id: postId,
        user_id: userId,
        guest_name: userId ? null : data.guest_name,
        content: data.content,
        parent_comment_id: data.parent_comment_id,
        is_approved: userId ? true : false,
      },
    });
  }

  /**
   * Chỉnh sửa nội dung bình luận sau khi kiểm tra đúng chủ sở hữu.
   */
  async editComment(commentId: number, userId: number, content: string) {
    const comment = await this.prisma.blog_comments.findUnique({ where: { comment_id: commentId } });
    if (!comment) throw new NotFoundException('Bình luận không tồn tại');
    if (comment.user_id !== userId) throw new BadRequestException('Bạn không có quyền sửa bình luận này');

    return await this.prisma.blog_comments.update({
      where: { comment_id: commentId },
      data: { content },
    });
  }

  private async deleteCommentWithReplies(commentId: number) {
    const run = async (client: any) => {
      const idsToDelete: number[] = [];
      let frontier: number[] = [commentId];
      while (frontier.length > 0) {
        idsToDelete.push(...frontier);
        const children = await client.blog_comments.findMany({
          where: { parent_comment_id: { in: frontier } },
          select: { comment_id: true },
        });
        frontier = Array.isArray(children) ? children.map((c: any) => c.comment_id) : [];
      }
      // Xóa từ cấp sâu nhất ngược lên bình luận gốc để tránh lỗi khóa ngoại tự tham chiếu (NoAction)
      for (let i = idsToDelete.length - 1; i >= 0; i--) {
        await client.blog_comments.delete({ where: { comment_id: idsToDelete[i] } });
      }
    };

    if (typeof this.prisma.$transaction === 'function') {
      await this.prisma.$transaction(async (tx: any) => run(tx));
    } else {
      await run(this.prisma);
    }
  }

  /**
   * Xóa bình luận cá nhân sau khi kiểm tra đúng người tạo bình luận (kèm các phản hồi bên trong).
   */
  async deleteMyComment(commentId: number, userId: number) {
    const comment = await this.prisma.blog_comments.findUnique({ where: { comment_id: commentId } });
    if (!comment) throw new NotFoundException('Bình luận không tồn tại');
    if (comment.user_id !== userId) throw new BadRequestException('Bạn không có quyền xóa bình luận này');

    await this.deleteCommentWithReplies(commentId);
    return { message: 'Đã xóa bình luận' };
  }

  /**
   * Lấy danh sách bình luận đã duyệt theo bài viết kèm cây phản hồi và phân trang.
   */
  async getComments(postId: number, query: any) {
    // B1: Thiết lập phân trang, chiều sắp xếp thời gian và chỉ lấy bình luận gốc đã duyệt (parent_comment_id = null)
    const page = query.page ? Number(query.page) : 1;
    const limit = query.limit ? Number(query.limit) : 5;
    const skip = (page - 1) * limit;
    
    const sortOrder = query.sortOrder === 'asc' ? 'asc' : 'desc';

    const where = { post_id: postId, is_approved: true, parent_comment_id: null };

    // B2: Tải kèm cây phản hồi (replies) đã duyệt sắp xếp tăng dần theo thời gian
    const [data, total] = await Promise.all([
      this.prisma.blog_comments.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: { select: { full_name: true, avatar_url: true } },
          replies: {
            where: { is_approved: true },
            include: { user: { select: { full_name: true, avatar_url: true } } },
            orderBy: { created_at: 'asc' },
          },
        },
        orderBy: [
          { created_at: sortOrder },
          { comment_id: sortOrder },
        ],
      }),
      this.prisma.blog_comments.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Tạo mới bài viết blog gắn với ID tác giả và kiểm tra trùng slug.
   */
  // Admin / Content Creator functions
  async createPost(userId: number, dto: CreatePostDto) {
    const existing = await this.prisma.blog_posts.findUnique({ where: { slug: dto.slug } });
    if (existing) throw new BadRequestException('Slug đã tồn tại');

    return await this.prisma.blog_posts.create({
      data: {
        title: dto.title,
        slug: dto.slug,
        content_html: dto.content,
        summary: dto.summary,
        thumbnail_url: dto.thumbnail_url,
        blog_category_id: dto.blog_category_id,
        author_user_id: userId,
        is_published: dto.is_published || false,
        published_at: dto.is_published ? new Date() : null,
      }
    });
  }

  /**
   * Cập nhật nội dung và trạng thái xuất bản của bài viết blog theo ID.
   */
  async updatePost(postId: number, dto: UpdatePostDto) {
    // B1: Kiểm tra bài viết tồn tại trước khi cập nhật
    const post = await this.prisma.blog_posts.findUnique({ where: { post_id: postId } });
    if (!post) throw new NotFoundException('Bài viết không tồn tại');

    // B2: Cập nhật nội dung và chỉ gán published_at mới khi bài viết chuyển từ nháp sang xuất bản
    try {
      return await this.prisma.blog_posts.update({
      where: { post_id: postId },
      data: {
        title: dto.title,
        slug: dto.slug,
        content_html: dto.content,
        summary: dto.summary,
        thumbnail_url: dto.thumbnail_url,
        blog_category_id: dto.blog_category_id,
        is_published: dto.is_published,
        published_at: dto.is_published && !post.is_published ? new Date() : post.published_at,
      }
      });
    } catch (e: any) {
      if (e?.code === 'P2002') throw new BadRequestException('Slug đã tồn tại');
      throw e;
    }
  }

  /**
   * Xóa bài viết blog theo ID.
   */
  async deletePost(postId: number) {
    const post = await this.prisma.blog_posts.findUnique({ where: { post_id: postId } });
    if (!post) throw new NotFoundException('Bài viết không tồn tại');

    await this.prisma.blog_posts.delete({ where: { post_id: postId } });
    return { message: 'Đã xóa bài viết' };
  }

  /**
   * Lấy danh sách bình luận phục vụ màn hình kiểm duyệt (lọc chờ duyệt / đã duyệt).
   */
  // Moderator functions
  async getAdminComments(query: any) {
    // Thiết lập phân trang và lọc bình luận theo trạng thái chờ duyệt (PENDING) hoặc đã duyệt (APPROVED)
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query.status === 'PENDING') where.is_approved = false;
    else if (query.status === 'APPROVED') where.is_approved = true;

    const [data, total] = await Promise.all([
      this.prisma.blog_comments.findMany({
        where,
        skip,
        take: limit,
        include: { 
          post: { select: { title: true, slug: true } },
          user: { select: { full_name: true, email: true } }
        },
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.blog_comments.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Cập nhật trạng thái phê duyệt (`is_approved`) của một bình luận theo ID.
   */
  async approveComment(commentId: number, isApproved: boolean) {
    const comment = await this.prisma.blog_comments.findUnique({ where: { comment_id: commentId } });
    if (!comment) throw new NotFoundException('Bình luận không tồn tại');

    return await this.prisma.blog_comments.update({
      where: { comment_id: commentId },
      data: { is_approved: isApproved },
    });
  }

  /**
   * Xóa một bình luận bất kỳ (kèm toàn bộ bình luận trả lời bên trong) dưới quyền kiểm duyệt viên/quản trị viên.
   */
  async deleteAdminComment(commentId: number) {
    const comment = await this.prisma.blog_comments.findUnique({ where: { comment_id: commentId } });
    if (!comment) throw new NotFoundException('Bình luận không tồn tại');

    await this.deleteCommentWithReplies(commentId);
    return { message: 'Đã xóa bình luận' };
  }
}
