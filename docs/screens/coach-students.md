# Coach: students and comments

Coach only. Desktop first. Data names refer to `supabase/migrations/0001_init.sql`.

### Coach: students: `/students`
![Coach: students](../design/images/students.png)
Left list of students and "+ Invite student". Right panel "{student}: assigned studies": each study with its category and "last viewed 2 days ago" or "not opened yet", and an Assign or Assigned button.

### Dialog: invite student
![Dialog: invite student](../design/images/invite-student.png)
Email, name (optional), "Cancel" and "Send invite". Creates an `invites` row and sends the email with `/accept-invite/[token]`.

### Coach: comments: `/comments`
![Coach: comments](../design/images/comments.png)
Filter New or Answered (answered means the coach has replied). Each comment shows student, study and move, text, and a reply box with a "Reply" button. A reply is a `comments` row with `parent_id`.
